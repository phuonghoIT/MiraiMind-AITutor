from unittest.mock import MagicMock, patch

from django.contrib.auth import get_user_model
from django.test import TestCase

from chat_bot.models import Conversation, Message
from chat_bot.services import (
    RECENT_MESSAGE_LIMIT,
    SUMMARY_BATCH_SIZE,
    ConversationService,
    MessageService,
)

User = get_user_model()


class ConversationServiceTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='alice', password='password123')
        self.other_user = User.objects.create_user(
            username='bob', password='password123'
        )
        self.service = ConversationService()

    def test_create_conversation(self):
        """Test tạo mới cuộc trò chuyện."""
        conv = self.service.create_conversation(user=self.user, title='Django Study')
        self.assertIsNotNone(conv.id)
        self.assertEqual(conv.title, 'Django Study')
        self.assertEqual(conv.user, self.user)

    def test_list_conversations(self):
        """Test lấy danh sách conversation chỉ thuộc về user được chỉ định."""
        self.service.create_conversation(user=self.user, title='Conv 1')
        self.service.create_conversation(user=self.user, title='Conv 2')
        self.service.create_conversation(user=self.other_user, title='Other Conv')

        user_convs = self.service.list_conversations(user=self.user)
        self.assertEqual(user_convs.count(), 2)
        self.assertTrue(all(c.user == self.user for c in user_convs))

    def test_get_conversation_success(self):
        """Test lấy đúng conversation của user."""
        conv = self.service.create_conversation(user=self.user, title='Target Conv')
        retrieved_conv = self.service.get_conversation(
            conversation_id=conv.id, user=self.user
        )
        self.assertEqual(retrieved_conv.id, conv.id)

    def test_get_conversation_not_found_or_other_user(self):
        """Test raise lỗi DoesNotExist khi không tìm thấy hoặc lấy nhầm của user khác."""
        conv = self.service.create_conversation(user=self.user, title='Private')

        # Sai ID
        with self.assertRaises(Conversation.DoesNotExist):
            self.service.get_conversation(conversation_id=99999, user=self.user)

        # Đúng ID nhưng sai user
        with self.assertRaises(Conversation.DoesNotExist):
            self.service.get_conversation(conversation_id=conv.id, user=self.other_user)

    def test_update_conversation(self):
        """Test cập nhật các trường dữ liệu của conversation."""
        conv = self.service.create_conversation(user=self.user, title='Old Title')
        updated_conv = self.service.update_conversation(
            conversation=conv, data={'title': 'Updated Title', 'summary': 'New Summary'}
        )

        conv.refresh_from_db()
        self.assertEqual(updated_conv.title, 'Updated Title')
        self.assertEqual(conv.title, 'Updated Title')
        self.assertEqual(conv.summary, 'New Summary')

    def test_delete_conversation_cascades_messages(self):
        """Test xóa conversation đồng thời xóa toàn bộ message liên quan qua CASCADE."""
        conv = self.service.create_conversation(user=self.user, title='To Delete')
        Message.objects.create(conversation=conv, role='user', content='Hello')
        Message.objects.create(conversation=conv, role='assistant', content='Hi')

        self.assertEqual(Message.objects.filter(conversation=conv).count(), 2)

        self.service.delete_conversation(conversation=conv)

        self.assertFalse(Conversation.objects.filter(id=conv.id).exists())
        self.assertEqual(Message.objects.filter(conversation_id=conv.id).count(), 0)


class MessageServiceTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='test_user', password='password123'
        )
        self.conversation = Conversation.objects.create(
            user=self.user, title='Chat Session'
        )

        # Mock LLM Client để không tốn API call thật
        self.patcher = patch('chat_bot.services.get_llm_client')
        self.mock_get_llm_client = self.patcher.start()
        self.mock_llm_client = MagicMock()
        self.mock_get_llm_client.return_value = self.mock_llm_client

        # Mock retrieval helper so tests don't call embedding model
        self.retrieval_patcher = patch('chat_bot.services.retrieve_similar_notes')
        self.mock_retrieval = self.retrieval_patcher.start()
        self.mock_retrieval.return_value = []

        self.service = MessageService()

    def tearDown(self):
        self.patcher.stop()
        self.retrieval_patcher.stop()

    def test_send_user_message_and_get_reply(self):
        """Test gửi tin nhắn, lưu tin nhắn người dùng và phản hồi từ LLM."""
        self.mock_llm_client.create_completion.return_value = 'Mock AI Answer'

        user_msg, ai_msg = self.service.send_user_message_and_get_reply(
            conversation=self.conversation,
            content='What is Django?',
            prompt='You are a helpful Python tutor.',
        )

        # Kiểm tra user message
        self.assertEqual(user_msg.role, 'user')
        self.assertEqual(user_msg.content, 'What is Django?')
        self.assertEqual(user_msg.conversation, self.conversation)

        # Kiểm tra AI message
        self.assertEqual(ai_msg.role, 'assistant')
        self.assertEqual(ai_msg.content, 'Mock AI Answer')
        self.assertEqual(ai_msg.conversation, self.conversation)

        # Kiểm tra DB lưu 2 tin nhắn
        self.assertEqual(self.conversation.messages.count(), 2)

    def test_call_llm_api_payload_structure(self):
        """Test định dạng và cấu trúc mảng messages gửi tới LLM."""
        self.mock_llm_client.create_completion.return_value = 'Test reply'

        # Đặt summary sẵn có cho conversation
        self.conversation.summary = 'User likes Python.'
        self.conversation.save()

        # Tạo sẵn 1 tin nhắn cũ
        Message.objects.create(
            conversation=self.conversation, role='user', content='Msg 1'
        )

        # Gọi hàm gửi tin nhắn mới
        self.service.send_user_message_and_get_reply(
            conversation=self.conversation,
            content='Msg 2',
            prompt='Custom System Prompt',
        )

        # Kiểm tra cấu trúc messages truyền vào create_completion
        expected_call_args = self.mock_llm_client.create_completion.call_args[1][
            'messages'
        ]

        # System prompt must be first
        self.assertEqual(
            expected_call_args[0], {'role': 'system', 'content': 'Custom System Prompt'}
        )

        # Conversation memory should appear in one of the system messages
        self.assertTrue(
            any(
                m.get('role') == 'system'
                and 'Conversation memory from earlier messages' in m.get('content', '')
                for m in expected_call_args
            )
        )

        # Ensure user messages are present
        self.assertIn({'role': 'user', 'content': 'Msg 1'}, expected_call_args)
        self.assertIn({'role': 'user', 'content': 'Msg 2'}, expected_call_args)

    def test_call_llm_api_respects_summarized_until_message_id(self):
        """Test chỉ lấy các tin nhắn sau mốc summarized_until_message_id khi gọi LLM."""
        self.mock_llm_client.create_completion.return_value = 'Test reply'

        msg1 = Message.objects.create(
            conversation=self.conversation, role='user', content='Msg 1 (Summarized)'
        )
        Message.objects.create(
            conversation=self.conversation,
            role='assistant',
            content='Reply 1 (Summarized)',
        )

        # Đánh dấu đã tóm tắt đến msg1
        self.conversation.summarized_until_message_id = msg1.id
        self.conversation.save()

        self.service.send_user_message_and_get_reply(
            conversation=self.conversation,
            content='Msg 2 (Unsummarized)',
            prompt='Prompt',
        )

        call_args = self.mock_llm_client.create_completion.call_args[1]['messages']
        messages_contents = [m['content'] for m in call_args]

        self.assertNotIn('Msg 1 (Summarized)', messages_contents)
        self.assertIn('Reply 1 (Summarized)', messages_contents)
        self.assertIn('Msg 2 (Unsummarized)', messages_contents)

    def test_update_conversation_summary_triggers_when_batch_size_reached(self):
        """Test tự động tóm tắt bộ nhớ khi số lượng tin nhắn chưa tóm tắt >= RECENT_MESSAGE_LIMIT + SUMMARY_BATCH_SIZE."""
        # Cần RECENT_MESSAGE_LIMIT (10) + SUMMARY_BATCH_SIZE (10) = 20 messages để kích hoạt
        total_messages_needed = RECENT_MESSAGE_LIMIT + SUMMARY_BATCH_SIZE

        # Tạo trước 19 messages
        for i in range(total_messages_needed - 1):
            Message.objects.create(
                conversation=self.conversation,
                role='user' if i % 2 == 0 else 'assistant',
                content=f'Message {i}',
            )

        self.mock_llm_client.create_completion.side_effect = [
            'Reply for msg 20',
            'Generated Summary Text',
        ]

        # Gửi tin nhắn thứ 20 (gây vượt ngưỡng và kích hoạt tóm tắt)
        self.service.send_user_message_and_get_reply(
            conversation=self.conversation,
            content='Message 19 (Trigger)',
            prompt='System prompt',
        )

        self.conversation.refresh_from_db()

        # LLM được gọi 2 lần: 1 lần sinh câu trả lời, 1 lần tạo tóm tắt
        self.assertEqual(self.mock_llm_client.create_completion.call_count, 2)
        self.assertEqual(self.conversation.summary, 'Generated Summary Text')
        self.assertIsNotNone(self.conversation.summarized_until_message_id)

    def test_update_conversation_summary_does_not_trigger_when_below_threshold(self):
        """Test không gọi tóm tắt nếu số tin nhắn chưa đủ ngưỡng SUMMARY_BATCH_SIZE."""
        self.mock_llm_client.create_completion.return_value = 'Normal Reply'

        # Chỉ có 5 tin nhắn (< 20)
        for i in range(5):
            Message.objects.create(
                conversation=self.conversation, role='user', content=f'Msg {i}'
            )

        self.service.send_user_message_and_get_reply(
            conversation=self.conversation,
            content='New message',
            prompt='System prompt',
        )

        self.conversation.refresh_from_db()

        # LLM chỉ được gọi đúng 1 lần cho sinh câu trả lời
        self.assertEqual(self.mock_llm_client.create_completion.call_count, 1)
        self.assertIsNone(self.conversation.summary)
        self.assertIsNone(self.conversation.summarized_until_message_id)
