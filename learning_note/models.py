from django.db import models

# Create your models here.


class LearningNote(models.Model):
    title = models.CharField(max_length=255, default="New Learning Note")
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    conversation = models.ForeignKey(
        "chat_bot.Conversation",  # Tham chiếu đến model Conversation trong app chat_bot
        on_delete=models.CASCADE,  # Xóa LearningNote nếu Conversation bị xóa
        related_name="learning_notes",  # Cho phép truy cập các LearningNote từ Conversation: conv.learning_notes.all()
    )

    class Meta:
        db_table = "learning_notes"  # Đặt tên bảng chính xác trong Postgres
        ordering = ["-created_at"]  # Sắp xếp learning notes mới nhất lên đầu

    def __str__(self):
        return f"{self.title} ({self.id})"
