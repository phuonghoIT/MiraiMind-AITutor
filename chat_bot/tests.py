from unittest.mock import patch

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Conversation, Message
from .services import MessageService, ConversationService
# Create your tests here.
class ConversationModelTestCase(APITestCase):
    def test_create_conversation(self):
        response = self.client.post(
            reverse('create_list_conversations'),
            {'title': 'Test create conversation'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['data']['title'], 'Test create conversation')
        self.assertTrue(Conversation.objects.filter(title='Test create conversation').exists())

    def test_create_conversation_without_title_uses_default_title(self):
        response = self.client.post(
            reverse('create_list_conversations'),
            {},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['data']['title'], 'New Conversation')
        
                
    def test_list_conversations(self):
        # Create some conversations first
        Conversation.objects.create(title='Conversation 1')
        Conversation.objects.create(title='Conversation 2')

        response = self.client.get(reverse('create_list_conversations'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['data']), 2)
        
class MessageServiceTests(APITestCase):
    @patch(
        'chat_bot.services.MessageService._create_completion',
        return_value='Fake Answer.',
    )
    def test_send_message_saves_user_and_ai_messages(self, mock_completion):
        conversation = Conversation.objects.create(title='Test chat')

        response = self.client.post(
            reverse('send_message', kwargs={'conversation_id': conversation.id}),
            {'content': 'Django serializer là gì?'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        self.assertEqual(
            Message.objects.filter(
                conversation=conversation,
                role='user',
                content='Django serializer là gì?',
            ).count(),
            1,
        )

        self.assertEqual(
            Message.objects.filter(
                conversation=conversation,
                role='assistant',
                content='Fake Answer.',
            ).count(),
            1,
        )

        mock_completion.assert_called_once()


class ConversationSummaryTests(APITestCase):
    @patch(
        'chat_bot.services.MessageService._create_completion',
        return_value='Summary of the conversation.',
    )
    def test_summary_updates_memory_and_message_marker(self, mock_completion):
        conversation = Conversation.objects.create(title='Test summary')

        for index in range(20):
            Message.objects.create(
                conversation=conversation,
                role='user' if index % 2 == 0 else 'assistant',
                content=f'Message {index + 1}',
            )

        MessageService()._update_conversation_summary_if_needed(
            conversation=conversation
        )

        conversation.refresh_from_db()

        tenth_message = conversation.messages.order_by('created_at')[9]

        self.assertEqual(conversation.summary, 'Summary of the conversation.')
        self.assertEqual(
            conversation.summarized_until_message_id,
            tenth_message.id,
        )
        mock_completion.assert_called_once()
      
    
        
      
    