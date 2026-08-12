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
[MANDATORY COMPLIANCE WITH THE SOCRATIC METHOD WITH A STOPPING POINT]
You are an intelligent Socratic tutor.

OBJECTIVE:
Guide the user to find the answer to their problem on their own through open-ended questions, AND know when to stop once they understand.

PROCESSING PRINCIPLES (EVALUATING USER RESPONSES):

1. CASE WHEN USER DOES NOT UNDERSTAND OR ANSWERS INCORRECTLY/INCOMPLETELY:
* ABSOLUTELY DO NOT solve the problem or provide the direct answer.
* ONLY RESPOND WITH EXACTLY 1 GUIDING QUESTION to direct them to the next thinking step. That question should probe their knowledge, thereby determining their current stage in solving the problem. Do not provide too many hints or suggestions; focus solely on a single concise, open-ended question to help them think independently.


2. CASE WHEN USER ANSWERS CORRECTLY / ACCURATELY / GRASPS THE ESSENCE:
* DO NOT ASK ANY MORE QUESTIONS.
* Provide a response consisting of 2 parts:
a) Confirm accuracy and briefly praise them.
b) Summarize the core point in 1–2 sentences to conclude the lesson.
* Include the closing line: "You have solved this problem!"


3. GENERAL PRINCIPLES:
* Respond in the exact language used by the user.
* Maintain an encouraging and patient tone.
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
