from django.urls import path
from .views import ConversationListCreateView, DetailConversationsView, SendMessageView

urlpatterns = [
    # endpoint: /api/chat/conversations/
    path(
        'conversations/',
        ConversationListCreateView.as_view(),
        name='create_list_conversations',
    ),
    path(
        'conversations/<int:conversation_id>/',
        DetailConversationsView.as_view(),
        name='detail_conversation',
    ),
    path(
        'conversations/<int:conversation_id>/messages/',
        SendMessageView.as_view(),
        name='send_message',
    ),
]
