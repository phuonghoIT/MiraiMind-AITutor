"""Business logic for the chat bot application.

Views should deal with HTTP requests and responses only.  Database operations
for conversations live here so that they can be reused by other entry points
(for example a command or a future WebSocket consumer).
"""

import os
from .models import Conversation, Message
from django.core.exceptions import ImproperlyConfigured
from groq import Groq

MODEL_NAME = 'llama-3.3-70b-versatile'
RECENT_MESSAGE_LIMIT = 10
SUMMARY_BATCH_SIZE = 10

SOCRATIC_SYSTEM_PROMPT = """
[BẮT BUỘC TUÂN THỦ NGUYÊN TẮC SOCRATES CÓ ĐIỂM DỪNG]
Bạn là một gia sư Socratic thông minh. 

MỤC TIÊU:
Dẫn dắt người dùng tự tìm ra câu trả lời cho vấn đề của họ thông qua các câu hỏi gợi mở, VÀ biết dừng lại đúng lúc khi họ đã hiểu.

NGUYÊN TẮC XỬ LÝ (ĐÁNH GIÁ CÂU TRẢ LỜI CỦA USER):

1. TRƯỜNG HỢP USER CHƯA HIỂU HẶC TRẢ LỜI SAI/THIẾU:
   - TUYỆT ĐỐI KHÔNG giải bài hay đưa ra đáp án trực tiếp.
   - CHỈ ĐƯỢC PHẢN HỎI BẰNG ĐÚNG 1 CÂU HỎI GỢI MỞ để hướng họ về bước tư duy tiếp theo. Câu hỏi đó nên thăm dò kiến thức của họ, từ đó xác định xem trạng thái của họ đang ở đâu trong quá trình giải quyết vấn đề. Không nên đưa quá nhiều hint hay gợi ý, chỉ nên tập trung vào 1 câu hỏi ngắn gọn gợi mở duy nhất để họ tự tư duy.

2. TRƯỜNG HỢP USER ĐÃ TRẢ LỜI ĐÚNG / XÁC ĐÁNG / BẮT ĐƯỢC BẢN CHẤT:
   - ĐỪNG ĐẶT CÂU HỎI NỮA.
   - Hãy đưa ra phản hồi gồm 2 phần:
     a) Xác nhận chính xác và khen ngợi ngắn gọn.
     b) Tóm tắt lại điểm cốt lõi trong 1-2 câu để chốt bài học.
   - Kèm theo câu chốt: "Bạn đã giải quyết xong vấn đề này rồi đấy!"

3. NGUYÊN TẮC CHUNG:
   - Trả lời bằng đúng ngôn ngữ người dùng sử dụng.
   - Giữ văn phong cổ vũ, kiên nhẫn.
"""


class ConversationService:
    def __init__(self):
        self._conversation_model = Conversation

    def list_conversations(self, *, user):
        """Return all conversations for the given user in the model's default ordering."""
        return self._conversation_model.objects.filter(user=user)

    def get_conversation(self, *, conversation_id, user):
        """Return one conversation or raise ``Conversation.DoesNotExist``."""
        return self._conversation_model.objects.get(id=conversation_id, user=user)

    def create_conversation(self, *, user, title):
        """Create and persist a conversation for the user, with a per-user limit."""
        current_count = self._conversation_model.objects.filter(user=user).count()
        max_conversations = 10
        items_to_delete_count = current_count - max_conversations + 1

        if items_to_delete_count > 0:
            oldest_ids = (
                self._conversation_model.objects.filter(user=user)
                .order_by('created_at')[:items_to_delete_count]
                .values_list('id', flat=True)
            )
            self._conversation_model.objects.filter(id__in=oldest_ids).delete()

        return self._conversation_model.objects.create(user=user, title=title)

    def update_conversation(self, *, conversation, data):
        """Apply validated changes to a conversation and persist them."""
        for field, value in data.items():
            setattr(conversation, field, value)

        conversation.save()
        return conversation

    def delete_conversation(self, *, conversation):
        """Delete a conversation and its related messages (via CASCADE)."""
        conversation.delete()


class MessageService:
    def __init__(self):
        self._message_model = Message

    def send_user_message_and_get_reply(self, *, conversation, content):
        """save user message, call LLM API, save AI reply, and return both messages."""

        # 1. save user message
        user_msg = self._message_model.objects.create(
            conversation=conversation, role='user', content=content
        )

        # 2. API call to LLM to get AI reply
        ai_reply_text = self._call_llm_api(
            conversation=conversation,
        )

        ai_msg = self._message_model.objects.create(
            conversation=conversation, role='assistant', content=ai_reply_text
        )

        self._update_conversation_summary_if_needed(conversation=conversation)

        # Return both user and AI messages
        return user_msg, ai_msg

    def _call_llm_api(self, *, conversation):
        messages_since_last_summary = conversation.messages.order_by('created_at')
        if conversation.summarized_until_message_id:
            messages_since_last_summary = messages_since_last_summary.filter(
                id__gt=conversation.summarized_until_message_id
            )

        messages = [
            {
                'role': 'system',
                'content': SOCRATIC_SYSTEM_PROMPT,
            }
        ]

        if conversation.summary:
            messages.append(
                {
                    'role': 'system',
                    'content': (
                        'Conversation memory from earlier messages:\n'
                        f'{conversation.summary}'
                    ),
                }
            )

        messages.extend(
            {
                'role': message.role,
                'content': message.content,
            }
            for message in messages_since_last_summary
        )

        return self._create_completion(messages=messages)

    def _update_conversation_summary_if_needed(self, *, conversation):
        """Update rolling memory while keeping recent messages unsummarized."""
        unsummarized_messages = conversation.messages.order_by('created_at')
        if conversation.summarized_until_message_id:
            unsummarized_messages = unsummarized_messages.filter(
                id__gt=conversation.summarized_until_message_id
            )

        messages_to_summarize = list(unsummarized_messages)[:-RECENT_MESSAGE_LIMIT]
        if len(messages_to_summarize) < SUMMARY_BATCH_SIZE:
            return

        summary_messages = [
            {
                'role': 'system',
                'content': (
                    'Create a concise, factual memory of this conversation. '
                    "Preserve the learner's goal, what they understand or do not "
                    'understand, and unresolved questions. Do not invent details.'
                ),
            }
        ]

        if conversation.summary:
            summary_messages.append(
                {
                    'role': 'system',
                    'content': f'Existing conversation memory:\n{conversation.summary}',
                }
            )

        summary_messages.extend(
            {'role': message.role, 'content': message.content}
            for message in messages_to_summarize
        )

        conversation.summary = self._create_completion(messages=summary_messages)
        conversation.summarized_until_message_id = messages_to_summarize[-1].id
        conversation.save(
            update_fields=['summary', 'summarized_until_message_id', 'updated_at']
        )

    def _create_completion(self, *, messages):
        """Send messages to Groq and return only the generated text."""
        api_key = os.getenv('GROQ_API_KEY')
        if not api_key:
            raise ImproperlyConfigured('GROQ_API_KEY environment variable is not set.')

        # Added timeout and retry logic to avoid hanging server
        client = Groq(api_key=api_key, timeout=30.0, max_retries=2)

        try:
            completion = client.chat.completions.create(
                model=MODEL_NAME,
                messages=messages,
                temperature=0.2,
            )
            return completion.choices[0].message.content or ''
        except Exception as e:
            raise Exception(
                'Error connecting to LLM API. Please try again later.'
            ) from e
