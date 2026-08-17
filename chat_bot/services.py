"""Business logic for the chat bot application.

Views should deal with HTTP requests and responses only.  Database operations
for conversations live here so that they can be reused by other entry points
(for example a command or a future WebSocket consumer).
"""

from core.llm import get_llm_client
from core.retrieval import retrieve_similar_notes
from config.constants import MAX_PASSAGE_CHARS, RAG_TOP_K

from .models import Conversation, Message

RECENT_MESSAGE_LIMIT = 10
SUMMARY_BATCH_SIZE = 10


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
        self.llm_client = get_llm_client()

    def send_user_message_and_get_reply(self, *, conversation, content, prompt):
        """save user message, call LLM API, save AI reply, and return both messages."""

        # 1. save user message
        user_msg = self._message_model.objects.create(
            conversation=conversation, role='user', content=content
        )

        # 2. Retrieval: find relevant user-owned learning notes
        retrieved = retrieve_similar_notes(content, conversation.user, top_k=RAG_TOP_K)

        # 3. API call to LLM to get AI reply (pass retrieved passages)
        ai_reply_text = self._call_llm_api(
            conversation=conversation, prompt=prompt, retrieved_passages=retrieved
        )

        ai_msg = self._message_model.objects.create(
            conversation=conversation, role='assistant', content=ai_reply_text
        )

        self._update_conversation_summary_if_needed(conversation=conversation)

        # Return both user and AI messages
        return user_msg, ai_msg

    def _call_llm_api(self, *, conversation, prompt, retrieved_passages=None):
        messages_since_last_summary = conversation.messages.order_by('created_at')
        if conversation.summarized_until_message_id:
            messages_since_last_summary = messages_since_last_summary.filter(
                id__gt=conversation.summarized_until_message_id
            )

        # 1. Chuẩn bị chuỗi context từ retrieved_passages
        if retrieved_passages:
            docs_lines = []
            for i, p in enumerate(retrieved_passages, start=1):
                snippet = (p.get('content') or '')[:MAX_PASSAGE_CHARS]
                docs_lines.append(f'[{i}] ({p.get("id")}) {p.get("title")}: {snippet}')
            context_str = '\n'.join(docs_lines)
        else:
            context_str = 'None (No personal learning notes found for this query).'

        # 2. Inject context trực tiếp vào template prompt
        formatted_system_prompt = prompt.format(context=context_str)

        messages = [
            {'role': 'system', 'content': formatted_system_prompt},
        ]

        # 3. Ký ức hội thoại (nếu có)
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

        # 4. Lịch sử tin nhắn gần nhất
        messages.extend(
            {
                'role': message.role,
                'content': message.content,
            }
            for message in messages_since_last_summary
        )

        return self.llm_client.create_completion(messages=messages)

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

        conversation.summary = self.llm_client.create_completion(
            messages=summary_messages
        )
        conversation.summarized_until_message_id = messages_to_summarize[-1].id
        conversation.save(
            update_fields=['summary', 'summarized_until_message_id', 'updated_at']
        )
