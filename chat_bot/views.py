from django.shortcuts import render

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .serializers import ConversationSerializer

class CreateConversationView(APIView):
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
