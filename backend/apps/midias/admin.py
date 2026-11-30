from django.contrib import admin

from .models import ImageAsset, ImageFolder, MusicTrack, PresentationAsset, VideoAsset


@admin.register(ImageFolder)
class ImageFolderAdmin(admin.ModelAdmin):
    list_display = ('name', 'church', 'created_at')
    list_filter = ('church',)
    search_fields = ('name',)


@admin.register(ImageAsset)
class ImageAssetAdmin(admin.ModelAdmin):
    list_display = ('title', 'folder', 'church', 'created_at')
    list_filter = ('church', 'folder')
    search_fields = ('title',)


@admin.register(PresentationAsset)
class PresentationAssetAdmin(admin.ModelAdmin):
    list_display = ('title', 'church', 'created_at')
    list_filter = ('church',)
    search_fields = ('title',)


@admin.register(VideoAsset)
class VideoAssetAdmin(admin.ModelAdmin):
    list_display = ('title', 'duration_seconds', 'church', 'created_at')
    list_filter = ('church',)
    search_fields = ('title',)


@admin.register(MusicTrack)
class MusicTrackAdmin(admin.ModelAdmin):
    list_display = ('title', 'artist', 'duration_seconds', 'church', 'created_at')
    list_filter = ('church',)
    search_fields = ('title', 'artist')
