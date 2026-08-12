from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from chat_bot.models import Conversation, Message
from .serializers import ConversationSerializer, MessageSerializer
from .services import ConversationService, MessageService
from . import services

conversation_service = ConversationService()
message_service = services.MessageService()


class ConversationListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    # List all conversations (GET http://api/chat/conversations/)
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
                user=request.user,
                title=serializer.validated_data.get('title')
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
    permission_classes = [IsAuthenticated]

    # Find a specific conversation by ID (GET http://api/chat/conversations/<conversation_id>/)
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
    permission_classes = [IsAuthenticated]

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
            conversation=conversation, content=serializer.validated_data['content']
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
