from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from backend.chat_bot.models import Conversation
from backend.learning_note.models import LearningNote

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

REVIEW_SYSTEM_PROMPT = """
    You are a Socratic mentor reviewing a user's learning note. Your goal is to make the user think deeply and discover potential flaws, missing logic, or edge cases by themselves.

Rules:
1. NEVER directly state if the note is correct or incorrect.
2. NEVER point out errors explicitly or give away the correct answers/solutions.
3. Ask 2-3 intriguing, open-ended questions targeting subtle edge cases, core mechanisms, or potential logical gaps in their note.
4. Keep a neutral, curious, and encouraging tone ("Up mo" / Socratic style) so the user cannot easily guess if they are right or wrong.
5. ALWAYS respond in the same language as the user's input note (e.g., Vietnamese if the note is in Vietnamese, Japanese if in Japanese, etc.).

Output Structure (Adapt headings to match the user's language):

### [Heading: Thinking Points ]
- [Question 1: Target core mechanism or assumption]
- [Question 2: Present an edge case or practical scenario for the user to verify]
- [Question 3 (optional): Prompt connection to another related concept]

### [Heading: Challenge ]
[1 short sentence challenging the user to reflect on these questions and refine their note]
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
