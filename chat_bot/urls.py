from django.urls import path
from .views import CreateConversationView  

urlpatterns = [
    # endpoint: /api/chat/conversations/
    path('conversations/', CreateConversationView.as_view(), name='create-conversation'),
]