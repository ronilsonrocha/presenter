import json

from django.db import transaction
from django.db.models import Q
from rest_framework import serializers

from apps.accounts.models import Church

from .models import BibleBook, BibleHistoryEntry, BibleVerse, BibleVersion, ChurchBibleVersion
from .services import import_verses_from_payload


class BibleVersionCatalogSerializer(serializers.ModelSerializer):
    """Serializer para catálogo global de versões disponíveis para download."""

    class Meta:
        model = BibleVersion
        fields = ['id', 'code', 'name', 'source', 'file_name']


class ChurchBibleVersionSerializer(serializers.ModelSerializer):
    """
    Serializer das versões instaladas em uma igreja (`ChurchBibleVersion`),
    expondo dados planos compatíveis com `BibleVersionOption` do frontend.
    """

    id = serializers.IntegerField(source='version.id', read_only=True)
    installation_id = serializers.IntegerField(source='id', read_only=True)
    code = serializers.CharField(source='version.code', read_only=True)
    name = serializers.CharField(source='version.name', read_only=True)
    source = serializers.CharField(source='version.source', read_only=True)
    file_name = serializers.CharField(source='version.file_name', read_only=True)
    is_custom = serializers.SerializerMethodField()

    class Meta:
        model = ChurchBibleVersion
        fields = [
            'id',
            'installation_id',
            'code',
            'name',
            'source',
            'file_name',
            'is_enabled',
            'is_custom',
        ]

    def get_is_custom(self, obj: ChurchBibleVersion) -> bool:
        return obj.version.church_id is not None


class BibleVersionImportSerializer(serializers.Serializer):
    """
    Valida a importação/criação de uma versão bíblica personalizada pela igreja
    (com arquivo JSON opcional ou payload estruturado).
    """

    code = serializers.CharField(max_length=16, trim_whitespace=True)
    name = serializers.CharField(max_length=120, trim_whitespace=True)
    file = serializers.FileField(required=False, allow_null=True)
    books = serializers.JSONField(required=False)

    def validate_code(self, value: str) -> str:
        normalized = value.strip().upper()
        if not normalized:
            raise serializers.ValidationError('Informe a sigla da versão da Bíblia.')
        church: Church = self.context['church']
        already_installed = ChurchBibleVersion.objects.filter(
            church=church,
            version__code__iexact=normalized,
        ).exists()
        already_custom = BibleVersion.objects.filter(
            church=church,
            code__iexact=normalized,
        ).exists()
        if already_installed or already_custom:
            raise serializers.ValidationError(
                f'A versão {normalized} já está cadastrada na igreja.'
            )
        return normalized

    @transaction.atomic
    def create(self, validated_data: dict[str, object]) -> ChurchBibleVersion:
        church: Church = self.context['church']
        code = str(validated_data['code'])
        raw_name = str(validated_data['name']).strip()
        formatted_name = (
            raw_name if raw_name.upper().startswith(code) else f'{code} — {raw_name}'
        )
        uploaded_file = validated_data.get('file')
        books_payload = validated_data.get('books')

        file_name = getattr(uploaded_file, 'name', '') if uploaded_file else ''
        version = BibleVersion.objects.create(
            church=church,
            code=code,
            name=formatted_name,
            source=BibleVersion.Source.CUSTOM,
            file=uploaded_file,  # type: ignore[misc]
            file_name=str(file_name),
        )

        if books_payload:
            import_verses_from_payload(version, {'books': books_payload})
        elif uploaded_file is not None:
            uploaded_file.seek(0)  # type: ignore[attr-defined]
            try:
                parsed = json.load(uploaded_file)  # type: ignore[arg-type]
            except (UnicodeDecodeError, json.JSONDecodeError) as exc:
                raise serializers.ValidationError(
                    {'file': 'Arquivo inválido. Envie um JSON estruturado válido.'}
                ) from exc
            import_verses_from_payload(version, parsed)

        return ChurchBibleVersion.objects.create(
            church=church,
            version=version,
            is_enabled=True,
        )


class BibleBookSerializer(serializers.ModelSerializer):
    class Meta:
        model = BibleBook
        fields = ['id', 'order', 'name', 'abbrev', 'testament', 'chapters_count']


class BibleVerseSerializer(serializers.ModelSerializer):
    book_name = serializers.CharField(source='book.name', read_only=True)
    version_code = serializers.CharField(source='version.code', read_only=True)

    class Meta:
        model = BibleVerse
        fields = [
            'id',
            'version_code',
            'book',
            'book_name',
            'chapter',
            'number',
            'text',
            'metric_badge',
        ]


class BibleHistoryEntrySerializer(serializers.ModelSerializer):
    """
    Serializer para o histórico recente de leitura/projeção bíblica da igreja.
    Aceita `version_code` para resolver a versão instalada na igreja do usuário.
    """

    version_code = serializers.CharField(write_only=True)
    book_name = serializers.CharField(source='book.name', read_only=True)

    class Meta:
        model = BibleHistoryEntry
        fields = [
            'id',
            'version_code',
            'book',
            'book_name',
            'chapter',
            'verse_number',
            'reference',
            'text',
            'created_at',
        ]
        read_only_fields = ['id', 'book_name', 'created_at']

    def to_representation(self, instance: BibleHistoryEntry) -> dict[str, object]:
        data = super().to_representation(instance)
        data['version_code'] = instance.version.code
        return data

    def validate(self, attrs: dict[str, object]) -> dict[str, object]:
        church: Church = self.context['church']
        raw_code = str(attrs.pop('version_code', '')).strip().upper()
        version = (
            BibleVersion.objects.filter(
                Q(church=church) | Q(church__isnull=True),
                code__iexact=raw_code,
            )
            .order_by('-church_id')
            .first()
        )
        if version is None:
            raise serializers.ValidationError({'version_code': f'Versão "{raw_code}" não encontrada.'})
        attrs['version'] = version
        return attrs

    def create(self, validated_data: dict[str, object]) -> BibleHistoryEntry:
        return BibleHistoryEntry.objects.create(**validated_data)
