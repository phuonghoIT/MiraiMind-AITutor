from django.shortcuts import render

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from chat_bot.models import Conversation
from .serializers import ConversationSerializer

class ConversationListCreateView(APIView):
    
    #List all conversations (GET http://api/chat/conversations/)
    def get(self, request):
            conversations = Conversation.objects.all()
            serializer = ConversationSerializer(conversations, many=True)
            return Response({
                "status": "success",
                "data": serializer.data
            }, status=status.HTTP_200_OK)
    
    #Create a new conversation (POST http://api/chat/conversations/)
    def post(self, request): # POST request to create a new conversation
        #serialize the incoming data using ConversationSerializer
        serializer = ConversationSerializer(data=request.data)
        
        if serializer.is_valid():
            
            conversation = serializer.save()
            
            
            return Response({
                "status": "success",
                "data": serializer.data  
            }, status=status.HTTP_201_CREATED)
        
        
        return Response({
            "status": "error",
            "errors": serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


class DetailConversationsView(APIView):
    # Find a specific conversation by ID (GET http://api/chat/conversations/<conversation_id>/)
    def get(self, request, conversation_id):
        try:
            conversation = Conversation.objects.get(id=conversation_id)
            serializer = ConversationSerializer(conversation)
            return Response({
                "status": "success",
                "data": serializer.data
            }, status=status.HTTP_200_OK)
        except Conversation.DoesNotExist:
            return Response({
                "status": "error",
                "message": "Conversation not found"
            }, status=status.HTTP_404_NOT_FOUND)
    
    
    # Delete a specific conversation by ID (DELETE http://api/chat/conversations/<conversation_id>/)        
    def delete(self, request, conversation_id):
        try:
            conversation = Conversation.objects.get(id=conversation_id)
            conversation.delete()
            return Response({
                "status": "success",
                "message": "Conversation deleted successfully"
            }, status=status.HTTP_204_NO_CONTENT)
        except Conversation.DoesNotExist:
            return Response({
                "status": "error",
                "message": "Conversation not found"
            }, status=status.HTTP_404_NOT_FOUND)
    
    
    # Change the title of a specific conversation by ID (PATCH http://api/chat/conversations/<conversation_id>/)        
    def patch(self, request, conversation_id):
        try:
            conversation = Conversation.objects.get(id=conversation_id)
            serializer = ConversationSerializer(conversation, data=request.data, partial=True)
            
            if serializer.is_valid():
                serializer.save()
                return Response({
                    "status": "success",
                    "data": serializer.data
                }, status=status.HTTP_200_OK)
            
            return Response({
                "status": "error",
                "errors": serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)
        
        except Conversation.DoesNotExist:
            return Response({
                "status": "error",
                "message": "Conversation not found"
            }, status=status.HTTP_404_NOT_FOUND)
                       
        