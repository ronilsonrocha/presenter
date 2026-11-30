from django.contrib import admin

from .models import BibleBook, BibleHistoryEntry, BibleVerse, BibleVersion, ChurchBibleVersion


@admin.register(BibleVersion)
class BibleVersionAdmin(admin.ModelAdmin):
    list_display = ('code', 'name', 'source', 'church', 'created_at')
    list_filter = ('source',)
    search_fields = ('code', 'name')


@admin.register(ChurchBibleVersion)
class ChurchBibleVersionAdmin(admin.ModelAdmin):
    list_display = ('church', 'version', 'is_enabled', 'updated_at')
    list_filter = ('is_enabled',)


@admin.register(BibleBook)
class BibleBookAdmin(admin.ModelAdmin):
    list_display = ('order', 'name', 'abbrev', 'testament', 'chapters_count')
    list_filter = ('testament',)
    search_fields = ('name', 'abbrev')


@admin.register(BibleVerse)
class BibleVerseAdmin(admin.ModelAdmin):
    list_display = ('version', 'book', 'chapter', 'number')
    list_filter = ('version', 'book')
    search_fields = ('text',)


@admin.register(BibleHistoryEntry)
class BibleHistoryEntryAdmin(admin.ModelAdmin):
    list_display = ('reference', 'version', 'church', 'user', 'created_at')
    list_filter = ('version', 'church')
    search_fields = ('reference', 'text')
