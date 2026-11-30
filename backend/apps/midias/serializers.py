from rest_framework import serializers

from apps.accounts.models import Church

from .models import ImageAsset, ImageFolder, MusicTrack, PresentationAsset, VideoAsset


class ImageFolderSerializer(serializers.ModelSerializer):
    class Meta:
        model = ImageFolder
        fields = ['id', 'name', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate_name(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('O nome da pasta é obrigatório.')
        church: Church = self.context['church']
        queryset = ImageFolder.objects.filter(church=church, name__iexact=cleaned)
        if self.instance is not None:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError('Já existe uma pasta com este nome na igreja.')
        return cleaned


class ImageAssetSerializer(serializers.ModelSerializer):
    """
    Serializer de imagens com suporte a vínculo por `folder` (id) ou `folder_name`
    (criando/reaproveitando a pasta na igreja automaticamente).
    """

    folder_name = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=120,
    )

    class Meta:
        model = ImageAsset
        fields = [
            'id',
            'title',
            'folder',
            'folder_name',
            'file',
            'preview_gradient',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate_folder(self, value: ImageFolder | None) -> ImageFolder | None:
        if value is not None:
            church: Church = self.context['church']
            if value.church_id != church.pk:
                raise serializers.ValidationError('Pasta inválida para esta igreja.')
        return value

    def to_representation(self, instance: ImageAsset) -> dict[str, object]:
        data = super().to_representation(instance)
        data['folder_name'] = instance.folder.name if instance.folder else ''
        return data

    def _resolve_folder(self, validated_data: dict[str, object]) -> None:
        folder_name = validated_data.pop('folder_name', None)
        if folder_name is not None and not validated_data.get('folder'):
            cleaned = str(folder_name).strip()
            if cleaned:
                church: Church = self.context['church']
                folder, _ = ImageFolder.objects.get_or_create(church=church, name=cleaned)
                validated_data['folder'] = folder

    def create(self, validated_data: dict[str, object]) -> ImageAsset:
        self._resolve_folder(validated_data)
        return super().create(validated_data)

    def update(self, instance: ImageAsset, validated_data: dict[str, object]) -> ImageAsset:
        self._resolve_folder(validated_data)
        return super().update(instance, validated_data)


class PresentationAssetSerializer(serializers.ModelSerializer):
    class Meta:
        model = PresentationAsset
        fields = ['id', 'title', 'file', 'accent_color', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class VideoAssetSerializer(serializers.ModelSerializer):
    class Meta:
        model = VideoAsset
        fields = [
            'id',
            'title',
            'duration_seconds',
            'file',
            'preview_gradient',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class MusicTrackSerializer(serializers.ModelSerializer):
    class Meta:
        model = MusicTrack
        fields = ['id', 'title', 'artist', 'duration_seconds', 'file', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']
