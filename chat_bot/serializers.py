from rest_framework import serializers
from .models import Conversation  # Import model Conversation 

class ConversationSerializer(serializers.ModelSerializer):
    # (required=False) & null == title can be blank and not required from FE, if not provided, default value will be used
    title = serializers.CharField(
        required=False, 
        allow_blank=True, 
        allow_null=True,
        default="Cuộc hội thoại mới"  
    )

    class Meta:
        model = Conversation
        # Backend send to FE only these fields, FE cannot send other fields to backend
        fields = ['id', 'title', 'created_at']
        
        # 'id' và 'created_at' FE can not send to backend, they are read-only fields
        read_only_fields = ['id', 'created_at']

    
    def validate_title(self, value):
        
        if not value or not value.strip():
            return "Cuộc hội thoại mới" 
        return value