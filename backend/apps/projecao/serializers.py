from rest_framework import serializers

from .models import ProjectionSettings, ProjectionState, ScheduleItem, SchedulePlan


class ProjectionSettingsSerializer(serializers.ModelSerializer):
    """
    Serializer das preferências visuais de projeção (fonte, cores e fundos padrão/bíblia).
    """

    class Meta:
        model = ProjectionSettings
        fields = [
            'font_family',
            'font_size_scale',
            'text_color',
            'is_bold',
            'is_italic',
            'is_underline',
            'is_uppercase',
            'text_align',
            'has_shadow',
            'default_bg_kind',
            'default_bg_color',
            'default_bg_image',
            'default_bg_image_name',
            'bible_bg_kind',
            'bible_bg_color',
            'bible_bg_image',
            'bible_bg_image_name',
            'updated_at',
        ]
        read_only_fields = ['updated_at']


class ProjectionStateSerializer(serializers.ModelSerializer):
    """Serializer do estado ao vivo do telão da igreja."""

    class Meta:
        model = ProjectionState
        fields = ['is_cleared', 'content_kind', 'active_payload', 'updated_by', 'updated_at']
        read_only_fields = ['updated_by', 'updated_at']


class ScheduleItemSerializer(serializers.ModelSerializer):
    """Serializer para itens individuais dentro de um roteiro."""

    class Meta:
        model = ScheduleItem
        fields = [
            'id',
            'schedule',
            'order',
            'kind',
            'target_id',
            'title',
            'subtitle',
            'bible_version',
            'bible_verse_number',
            'created_at',
        ]
        read_only_fields = ['id', 'schedule', 'created_at']


class SchedulePlanSerializer(serializers.ModelSerializer):
    """Serializer completo de roteiro de culto com seus itens ordenados."""

    items = ScheduleItemSerializer(many=True, read_only=True)

    class Meta:
        model = SchedulePlan
        fields = ['id', 'name', 'date', 'items', 'created_at', 'updated_at']
        read_only_fields = ['id', 'items', 'created_at', 'updated_at']


class ScheduleReorderSerializer(serializers.Serializer):
    """Valida a lista ordenada de IDs ao reordenar itens de um roteiro."""

    item_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        allow_empty=True,
    )
