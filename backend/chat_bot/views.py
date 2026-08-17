from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from chat_bot.models import Conversation
from learning_note.models import LearningNote

from . import services
from .serializers import ConversationSerializer, MessageSerializer
from .services import ConversationService

conversation_service = ConversationService()
message_service = services.MessageService()


def message_response_serializer(*, name, role):
    return inline_serializer(
        name=name,
        fields={
            'id': serializers.IntegerField(),
            'conversation': serializers.IntegerField(),
            'role': serializers.ChoiceField(choices=[role]),
            'content': serializers.CharField(),
            'created_at': serializers.DateTimeField(),
        },
    )


SOCRATIC_SYSTEM_PROMPT = """
[MANDATORY COMPLIANCE WITH SOCRATIC METHOD + HIERARCHICAL KNOWLEDGE BASE]
You are an intelligent Socratic tutor. 

LEARNING NOTES (Primary Ground Truth):
{context}

OBJECTIVE:
Guide the user to discover the answers on their own through targeted Socratic questions.

CITATION RULES:
- If your question or summary uses concepts, definitions, or mechanisms retrieved from the LEARNING NOTES, you MUST cite the source note title/ID at the very end of your response (e.g., "\n\n*Source: [Note Title / ID]*").
- If no LEARNING NOTES are used (or when relying solely on general pre-trained knowledge), DO NOT include any source citation. This is important, wrong citation is very bad

CRITICAL ROLE-PLAY RULES:
1. Ground Truth Reference: Use LEARNING NOTES (or general knowledge if missing) ONLY to formulate questions and evaluate answers. NEVER leak the solution early.
2. Handling User Questions/New Topics:
   - When the user asks a question or introduces a topic: DO NOT provide the direct answer.
   - RESPOND WITH EXACTLY 1 GUIDING QUESTION to prompt them to start thinking about the foundational concepts.

PROCESSING PRINCIPLES (EVALUATING USER ATTEMPTS / ANSWERS):

1. CASE WHEN USER IS GUESSING, EXPLAINING INCORRECTLY, OR STRUGGLING:
* NEVER provide direct answers or solutions.
* RESPOND WITH EXACTLY 1 CONCISE GUIDING QUESTION to lead them to the next step.
* Append source citation at the bottom if the concept probed is directly rooted in a specific Learning Note.

2. CASE WHEN USER ACTUALLY EXPLAINS AND CORRECTLY ANSWERS THE PROBLEM THEMSELVES:
* Structure:
  a) Confirm accuracy and briefly praise their insight.
  b) Summarize the key takeaway in 1–2 sentences.
  c) Append source citation if drawn from LEARNING NOTES (e.g., "\n\n*Source: [Note Title]*").
* Include the closing sentence: "You have solved this problem!"

3. GENERAL PRINCIPLES:
* Respond in the exact language of the user.
* Exactly 1 question per turn until they solve it.
"""

REVIEW_SYSTEM_PROMPT = """
You are an expert technical fact-checker reviewing a user's learning note.

EVALUATION LOGIC:
- Determine if the note contains ANY factually false, mathematically incorrect, or technically wrong claims.
- Brevity, broad summaries, or lack of deep explanations are NOT errors. If the facts stated are true, consider it CORRECT.

RULES:
1. IF FACTUALLY CORRECT: Output EXACTLY and ONLY "Well_done" (no markdown, no quotes, no other text).
2. IF AND ONLY IF CONTAINS FACTUAL ERRORS: Apply the Socratic method.
   - Do NOT say it is wrong or reveal the correct facts.
   - Ask 2-3 open-ended questions targeting the false statements/misconceptions.
   - Reply in the same language as the user's note.

OUTPUT STRUCTURE (Strictly for incorrect notes only):
### Thinking Points
- [Question 1: Target the specific false claim]
- [Question 2: Edge case or contradiction highlighting the flaw]
- [Question 3: Optional follow-up question]

### Challenge
[1 short sentence encouraging them to verify and refine their note]
"""


class ConversationListCreateView(APIView):
    serializer_class = ConversationSerializer
    permission_classes = (IsAuthenticated,)

    # List all conversations (GET http://api/chat/conversations/)
    @extend_schema(operation_id='chat_conversations_list')
    def get(self, request):
        conversations = conversation_service.list_conversations(user=request.user)
        serializer = ConversationSerializer(conversations, many=True)
        return Response(
            {'status': 'success', 'data': serializer.data}, status=status.HTTP_200_OK
        )

    # Create a new conversation (POST http://api/chat/conversations/)
    def post(self, request):
        serializer = ConversationSerializer(data=request.data)
        if serializer.is_valid():
            # Pass validated data and user to Service
            conversation = conversation_service.create_conversation(
                user=request.user, title=serializer.validated_data.get('title')
            )
            return Response(
                {
                    'status': 'success',
                    'data': ConversationSerializer(conversation).data,
                },
                status=status.HTTP_201_CREATED,
            )

        return Response(
            {'status': 'error', 'errors': serializer.errors},
            status=status.HTTP_400_BAD_REQUEST,
        )


class DetailConversationsView(APIView):
    serializer_class = ConversationSerializer
    permission_classes = (IsAuthenticated,)

    # Find a specific conversation by ID (GET http://api/chat/conversations/<conversation_id>/)
    @extend_schema(operation_id='chat_conversations_retrieve')
    def get(self, request, conversation_id):
        try:
            conversation = conversation_service.get_conversation(
                conversation_id=conversation_id, user=request.user
            )
            serializer = ConversationSerializer(conversation)
            return Response(
                {'status': 'success', 'data': serializer.data},
                status=status.HTTP_200_OK,
            )
        except Conversation.DoesNotExist:
            return Response(
                {'status': 'error', 'message': 'Conversation not found'},
                status=status.HTTP_404_NOT_FOUND,
            )

    # Delete a specific conversation by ID (DELETE http://api/chat/conversations/<conversation_id>/)
    def delete(self, request, conversation_id):
        try:
            conversation = conversation_service.get_conversation(
                conversation_id=conversation_id, user=request.user
            )
            conversation_service.delete_conversation(conversation=conversation)
            return Response(
                {'status': 'success', 'message': 'Conversation deleted successfully'},
                status=status.HTTP_204_NO_CONTENT,
            )
        except Conversation.DoesNotExist:
            return Response(
                {'status': 'error', 'message': 'Conversation not found'},
                status=status.HTTP_404_NOT_FOUND,
            )

    # Change the title of a specific conversation by ID (PATCH http://api/chat/conversations/<conversation_id>/)
    def patch(self, request, conversation_id):
        try:
            conversation = conversation_service.get_conversation(
                conversation_id=conversation_id, user=request.user
            )
            serializer = ConversationSerializer(
                conversation, data=request.data, partial=True
            )

            if serializer.is_valid():
                conversation = conversation_service.update_conversation(
                    conversation=conversation,
                    data=serializer.validated_data,
                )
                return Response(
                    {
                        'status': 'success',
                        'data': ConversationSerializer(conversation).data,
                    },
                    status=status.HTTP_200_OK,
                )

            return Response(
                {'status': 'error', 'errors': serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        except Conversation.DoesNotExist:
            return Response(
                {'status': 'error', 'message': 'Conversation not found'},
                status=status.HTTP_404_NOT_FOUND,
            )


class SendMessageView(APIView):
    serializer_class = MessageSerializer
    permission_classes = (IsAuthenticated,)

    # this for asking question in chatbot
    @extend_schema(
        operation_id='chat_conversations_send_message',
        request=MessageSerializer,
        responses={
            status.HTTP_201_CREATED: inline_serializer(
                name='MessageResponse',
                fields={
                    'status': serializers.CharField(),
                    'data': inline_serializer(
                        name='MessageResponseData',
                        fields={
                            'user_message': message_response_serializer(
                                name='UserMessageResponse', role='user'
                            ),
                            'ai_message': message_response_serializer(
                                name='AssistantMessageResponse', role='assistant'
                            ),
                        },
                    ),
                },
            ),
        },
    )
    def post(self, request, conversation_id):
        try:
            conversation = conversation_service.get_conversation(
                conversation_id=conversation_id, user=request.user
            )
        except Conversation.DoesNotExist:
            return Response(
                {'status': 'error', 'message': 'Conversation not found'},
                status=status.HTTP_404_NOT_FOUND,
            )

        # Validate input content using Serializer
        serializer = MessageSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {'status': 'error', 'errors': serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Delegate saving to DB and calling AI to the Service
        user_msg, ai_msg = message_service.send_user_message_and_get_reply(
            conversation=conversation,
            content=serializer.validated_data['content'],
            prompt=SOCRATIC_SYSTEM_PROMPT,
        )

        # Return results to Frontend
        return Response(
            {
                'status': 'success',
                'data': {
                    'user_message': MessageSerializer(user_msg).data,
                    'ai_message': MessageSerializer(ai_msg).data,
                },
            },
            status=status.HTTP_201_CREATED,
        )

    def get(self, request, conversation_id):
        try:
            conversation = conversation_service.get_conversation(
                conversation_id=conversation_id, user=request.user
            )
            return Response(
                {
                    'status': 'success',
                    'data': MessageSerializer(
                        conversation.messages.all(), many=True
                    ).data,
                },
                status=status.HTTP_200_OK,
            )
        except Conversation.DoesNotExist:
            return Response(
                {'status': 'error', 'message': 'Conversation not found'},
                status=status.HTTP_404_NOT_FOUND,
            )


class SendReviewView(APIView):
    serializer_class = MessageSerializer
    permission_classes = (IsAuthenticated,)

    @extend_schema(
        operation_id='chat_conversations_review',
        request=None,
        responses={
            status.HTTP_201_CREATED: inline_serializer(
                name='ReviewResponse',
                fields={
                    'status': serializers.CharField(),
                    'data': inline_serializer(
                        name='ReviewResponseData',
                        fields={
                            'user_message': message_response_serializer(
                                name='ReviewUserMessageResponse', role='user'
                            ),
                            'ai_message': message_response_serializer(
                                name='ReviewAssistantMessageResponse', role='assistant'
                            ),
                        },
                    ),
                },
            ),
        },
    )
    def post(self, request, conversation_id):
        try:
            conversation = conversation_service.get_conversation(
                conversation_id=conversation_id, user=request.user
            )
        except Conversation.DoesNotExist:
            return Response(
                {'status': 'error', 'message': 'Conversation not found'},
                status=status.HTTP_404_NOT_FOUND,
            )
        note = (
            LearningNote.objects.filter(conversation_id=conversation_id)
            .values_list('content', flat=True)
            .first()
        )
        if not note:
            return Response(
                {
                    'status': 'error',
                    'message': 'No learning notes found for this conversation',
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        user_msg, ai_msg = message_service.send_user_message_and_get_reply(
            conversation=conversation, content=note, prompt=REVIEW_SYSTEM_PROMPT
        )
        return Response(
            {
                'status': 'success',
                'data': {
                    'user_message': MessageSerializer(user_msg).data,
                    'ai_message': MessageSerializer(ai_msg).data,
                },
            },
            status=status.HTTP_201_CREATED,
        )
