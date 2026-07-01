"""UI 选项模型 → yt-dlp YoutubeDL 参数字典 的映射器"""
import os
import subprocess


def _detect_system_proxy() -> str | None:
    """自动检测系统代理地址"""
    # 1. 检查环境变量
    for var in ('HTTPS_PROXY', 'https_proxy', 'HTTP_PROXY', 'http_proxy', 'ALL_PROXY', 'all_proxy'):
        val = os.environ.get(var)
        if val:
            return val

    # 2. 快速端口扫描 + 代理验证
    import socket
    common_ports = [7897, 7890, 10809, 1080, 8118, 8888, 7891, 9090]
    for port in common_ports:
        # 先用 socket 快速检查端口是否开放
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.settimeout(0.5)
        if s.connect_ex(('127.0.0.1', port)) != 0:
            s.close()
            continue
        s.close()
        # 端口开放，验证是否为 HTTP 代理
        host = f'http://127.0.0.1:{port}'
        try:
            import urllib.request
            proxy_handler = urllib.request.ProxyHandler({'http': host, 'https': host})
            opener = urllib.request.build_opener(proxy_handler)
            opener.addheaders = [('User-Agent', 'yt-dlp')]
            opener.open(urllib.request.Request('http://www.google.com', method='HEAD'), timeout=2)
            return host
        except Exception:
            continue

    return None


def map_options(ui_opts) -> dict:
    """将前端 YdlOptions 转化为 YoutubeDL 接受的参数字典

    Args:
        ui_opts: YdlOptions Pydantic 模型实例

    Returns:
        可直接传给 YoutubeDL.__init__() 的参数字典
    """
    opts = {}

    # 自动检测代理（如果用户没有手动设置）
    if not ui_opts.proxy:
        detected = _detect_system_proxy()
        if detected:
            opts['proxy'] = detected

    # === 通用 ===
    if ui_opts.ignoreerrors:
        opts['ignoreerrors'] = True
    if ui_opts.extract_flat:
        opts['extract_flat'] = 'in_playlist'
    if ui_opts.no_playlist:
        opts['noplaylist'] = True

    # === 视频选择 ===
    if ui_opts.playlist_start is not None:
        opts['playliststart'] = ui_opts.playlist_start
    if ui_opts.playlist_end is not None:
        opts['playlistend'] = ui_opts.playlist_end
    if ui_opts.playlist_items:
        opts['playlist_items'] = ui_opts.playlist_items
    if ui_opts.match_filters:
        opts['match_filter'] = None  # 由 yt-dlp 的 match_filter 回调处理，这里仅占位
    if ui_opts.date:
        opts['date'] = ui_opts.date
    if ui_opts.datebefore:
        opts['datebefore'] = ui_opts.datebefore
    if ui_opts.dateafter:
        opts['dateafter'] = ui_opts.dateafter
    if ui_opts.min_filesize:
        opts['min_filesize'] = ui_opts.min_filesize
    if ui_opts.max_filesize:
        opts['max_filesize'] = ui_opts.max_filesize
    if ui_opts.age_limit is not None:
        opts['age_limit'] = ui_opts.age_limit
    if ui_opts.download_archive:
        opts['download_archive'] = ui_opts.download_archive
    if ui_opts.max_downloads is not None:
        opts['max_downloads'] = ui_opts.max_downloads
    if ui_opts.break_on_existing:
        opts['break_on_existing'] = True

    # === 网络 ===
    if ui_opts.proxy:
        opts['proxy'] = ui_opts.proxy
    if ui_opts.socket_timeout is not None:
        opts['socket_timeout'] = ui_opts.socket_timeout
    if ui_opts.source_address:
        opts['source_address'] = ui_opts.source_address
    if ui_opts.impersonate:
        opts['impersonate'] = ui_opts.impersonate

    # === 下载选项 ===
    if ui_opts.format:
        opts['format'] = ui_opts.format
    if ui_opts.format_sort:
        opts['format_sort'] = ui_opts.format_sort
    if ui_opts.format_sort_force:
        opts['format_sort_force'] = True
    if ui_opts.merge_output_format:
        opts['merge_output_format'] = ui_opts.merge_output_format
    if ui_opts.video_multistreams:
        opts['allow_multiple_video_streams'] = True
    if ui_opts.audio_multistreams:
        opts['allow_multiple_audio_streams'] = True
    if ui_opts.concurrent_fragments > 1:
        opts['concurrent_fragment_downloads'] = ui_opts.concurrent_fragments
    if ui_opts.limit_rate:
        opts['ratelimit'] = ui_opts.limit_rate
    if ui_opts.retries != 10:
        opts['retries'] = ui_opts.retries
    if ui_opts.fragment_retries != 10:
        opts['fragment_retries'] = ui_opts.fragment_retries
    if ui_opts.file_access_retries != 3:
        opts['file_access_retries'] = ui_opts.file_access_retries
    if ui_opts.skip_unavailable_fragments:
        opts['skip_unavailable_fragments'] = True
    if ui_opts.keep_fragments:
        opts['keep_fragments'] = True
    if ui_opts.hls_use_mpegts:
        opts['hls_use_mpegts'] = True
    if ui_opts.download_sections:
        opts['download_ranges'] = None  # 需要特殊处理
    if ui_opts.external_downloader:
        opts['external_downloader'] = ui_opts.external_downloader

    # === 文件系统 ===
    outtmpl = ui_opts.output_template or '%(title)s [%(id)s].%(ext)s'
    opts['outtmpl'] = {'default': outtmpl}

    opts['output_na_placeholder'] = ui_opts.output_na_placeholder

    if ui_opts.output_dir:
        opts['paths'] = {'home': ui_opts.output_dir}

    if ui_opts.restrict_filenames:
        opts['restrictfilenames'] = True
    if ui_opts.windows_filenames:
        opts['windowsfilenames'] = True
    if ui_opts.trim_filenames > 0:
        opts['trim_file_name'] = ui_opts.trim_filenames
    if ui_opts.no_overwrites:
        opts['nooverwrites'] = True
    if not ui_opts.continue_dl:
        opts['continue_dl'] = False
    if ui_opts.no_part:
        opts['nopart'] = True
    if ui_opts.write_description:
        opts['writedescription'] = True
    if ui_opts.write_info_json:
        opts['writeinfojson'] = True
    if ui_opts.write_comments:
        opts['writecomments'] = True

    # === 认证 ===
    if ui_opts.username:
        opts['username'] = ui_opts.username
    if ui_opts.password:
        opts['password'] = ui_opts.password
    if ui_opts.twofactor:
        opts['twofactor'] = ui_opts.twofactor
    if ui_opts.netrc:
        opts['netrc'] = True
    if ui_opts.video_password:
        opts['videopassword'] = ui_opts.video_password
    if ui_opts.cookies:
        opts['cookiefile'] = ui_opts.cookies
    if ui_opts.cookies_from_browser:
        opts['cookiesfrombrowser'] = ui_opts.cookies_from_browser

    # === 字幕 ===
    if ui_opts.write_subs:
        opts['writesubtitles'] = True
    if ui_opts.write_auto_subs:
        opts['writeautomaticsub'] = True
    if ui_opts.sub_format != 'best':
        opts['subtitlesformat'] = ui_opts.sub_format
    if ui_opts.sub_langs:
        opts['subtitleslangs'] = ui_opts.sub_langs

    # === 缩略图 ===
    if ui_opts.write_thumbnail:
        opts['writethumbnail'] = True
    if ui_opts.write_all_thumbnails:
        opts['write_all_thumbnails'] = True

    # === 网络快捷方式 ===
    if ui_opts.write_link:
        opts['writelink'] = True
    if ui_opts.write_url_link:
        opts['writeurllink'] = True
    if ui_opts.write_webloc_link:
        opts['writewebloclink'] = True
    if ui_opts.write_desktop_link:
        opts['writedesktoplink'] = True

    # === 后处理 ===
    if ui_opts.extract_audio:
        opts['postprocessors'] = _build_postprocessors(ui_opts)

    if ui_opts.remux_video:
        _ensure_pp(opts, 'remux_video', ui_opts.remux_video)
    if ui_opts.recode_video:
        _ensure_pp(opts, 'recode_video', ui_opts.recode_video)
    if ui_opts.keep_video:
        opts['keepvideo'] = True
    if ui_opts.embed_subs:
        _ensure_pp(opts, 'embed_subs')
    if ui_opts.embed_thumbnail:
        _ensure_pp(opts, 'embed_thumbnail')
    if ui_opts.embed_metadata:
        _ensure_pp(opts, 'embed_metadata')
    if ui_opts.embed_chapters:
        _ensure_pp(opts, 'embed_chapters')
    if ui_opts.embed_info_json:
        _ensure_pp(opts, 'embed_info_json')
    if ui_opts.xattrs:
        _ensure_pp(opts, 'xattrs')
    if ui_opts.concat_playlist != 'never':
        opts['concat_playlist'] = ui_opts.concat_playlist
    if ui_opts.fixup:
        opts['fixup'] = ui_opts.fixup
    if ui_opts.ffmpeg_location:
        opts['ffmpeg_location'] = ui_opts.ffmpeg_location
    if ui_opts.convert_subs:
        _ensure_sub_convert_pp(opts, ui_opts.convert_subs)
    if ui_opts.convert_thumbnails:
        _ensure_thumb_convert_pp(opts, ui_opts.convert_thumbnails)
    if ui_opts.split_chapters:
        _ensure_pp(opts, 'split_chapters')
    if ui_opts.remove_chapters:
        _ensure_chapter_remove_pp(opts, ui_opts.remove_chapters)
    if ui_opts.force_keyframes_at_cuts:
        opts['force_keyframes_at_cuts'] = True
    if ui_opts.parse_metadata:
        _ensure_metadata_parser_pp(opts, ui_opts.parse_metadata)

    # === SponsorBlock ===
    if ui_opts.sponsorblock_mark:
        opts['sponsorblock_mark'] = ui_opts.sponsorblock_mark
        opts['sponsorblock_chapter_title'] = ui_opts.sponsorblock_chapter_title
    if ui_opts.sponsorblock_remove:
        opts['sponsorblock_remove'] = ui_opts.sponsorblock_remove

    # === 执行命令 ===
    if ui_opts.exec_cmd:
        if 'postprocessors' not in opts:
            opts['postprocessors'] = []
        opts['postprocessors'].append({
            'key': 'ExecAfterDownload',
            'exec_cmd': ui_opts.exec_cmd,
        })

    # === 高级 ===
    if ui_opts.quiet:
        opts['quiet'] = True
    if ui_opts.verbose:
        opts['verbose'] = True
    if ui_opts.simulate:
        opts['simulate'] = True
    if ui_opts.skip_download:
        opts['skip_download'] = True
    if ui_opts.encoding:
        opts['encoding'] = ui_opts.encoding
    if ui_opts.no_check_certificates:
        opts['nocheckcertificate'] = True
    if ui_opts.prefer_insecure:
        opts['prefer_insecure'] = True
    if ui_opts.user_agent:
        opts['user_agent'] = ui_opts.user_agent
    if ui_opts.referer:
        opts['referer'] = ui_opts.referer
    if ui_opts.add_headers:
        opts['http_headers'] = ui_opts.add_headers
    if ui_opts.sleep_requests is not None:
        opts['sleep_interval_requests'] = ui_opts.sleep_requests
    if ui_opts.sleep_interval is not None:
        opts['sleep_interval'] = ui_opts.sleep_interval
    if ui_opts.max_sleep_interval is not None:
        opts['max_sleep_interval'] = ui_opts.max_sleep_interval
    if ui_opts.sleep_subtitles:
        opts['sleep_interval_subtitles'] = ui_opts.sleep_subtitles
    if ui_opts.compat_opts:
        opts['compat_opts'] = ui_opts.compat_opts
    if ui_opts.extractor_args:
        opts['extractor_args'] = ui_opts.extractor_args

    return opts


def _build_postprocessors(ui_opts) -> list:
    """构建后处理器列表"""
    pps = []

    # FFmpegExtractAudio
    if ui_opts.extract_audio:
        audio_pp = {
            'key': 'FFmpegExtractAudio',
        }
        if ui_opts.audio_format != 'best':
            audio_pp['preferredcodec'] = ui_opts.audio_format
        if ui_opts.audio_quality != '5':
            audio_pp['preferredquality'] = ui_opts.audio_quality
        pps.append(audio_pp)

    # FFmpegMetadata
    if ui_opts.embed_metadata or ui_opts.embed_chapters or ui_opts.embed_info_json:
        meta_pp = {'key': 'FFmpegMetadata'}
        if ui_opts.embed_chapters:
            meta_pp['add_chapters'] = True
        if ui_opts.embed_info_json:
            meta_pp['add_infojson'] = True
        pps.append(meta_pp)

    # FFmpegEmbedSubtitle
    if ui_opts.embed_subs:
        pps.append({'key': 'FFmpegEmbedSubtitle'})

    # EmbedThumbnail
    if ui_opts.embed_thumbnail:
        pps.append({'key': 'EmbedThumbnail'})

    # FFmpegSplitChapters
    if ui_opts.split_chapters:
        pps.append({'key': 'FFmpegSplitChapters'})

    # XAttrMetadata
    if ui_opts.xattrs:
        pps.append({'key': 'XAttrMetadata'})

    # ModifyChapters (for SponsorBlock remove)
    if ui_opts.sponsorblock_remove:
        pps.append({
            'key': 'ModifyChapters',
            'remove_sponsor_segments': ui_opts.sponsorblock_remove,
        })

    # ModifyChapters (for remove_chapters)
    if ui_opts.remove_chapters:
        pps.append({
            'key': 'ModifyChapters',
            'remove_chapters_patterns': ui_opts.remove_chapters,
        })

    # MetadataParser
    if ui_opts.parse_metadata:
        pps.append({
            'key': 'MetadataParser',
            'actions': ui_opts.parse_metadata,
        })

    return pps if pps else None


def _ensure_pp(opts: dict, pp_key: str, *args):
    """确保后处理器列表中包含指定的后处理器"""
    pp_added = {
        'FFmpegVideoRemuxer': {'key': 'FFmpegVideoRemuxer', 'preferedformat': args[0] if args else None},
        'FFmpegVideoConvertor': {'key': 'FFmpegVideoConvertor', 'preferedformat': args[0] if args else None},
        'FFmpegExtractAudio': {'key': 'FFmpegExtractAudio'},
        'FFmpegMetadata': {'key': 'FFmpegMetadata'},
        'FFmpegEmbedSubtitle': {'key': 'FFmpegEmbedSubtitle'},
        'EmbedThumbnail': {'key': 'EmbedThumbnail'},
        'XAttrMetadata': {'key': 'XAttrMetadata'},
        'FFmpegSplitChapters': {'key': 'FFmpegSplitChapters'},
    }.get(pp_key)

    if not pp_added:
        return

    if 'postprocessors' not in opts:
        opts['postprocessors'] = []

    for pp_def in (opts.get('postprocessors') or []):
        if isinstance(pp_def, dict) and pp_def.get('key') == pp_key:
            return

    # 清理 None 值
    clean = {k: v for k, v in pp_added.items() if v is not None}
    opts['postprocessors'].append(clean)


def _ensure_sub_convert_pp(opts: dict, fmt: str):
    if 'postprocessors' not in opts:
        opts['postprocessors'] = []
    opts['postprocessors'].append({
        'key': 'FFmpegSubtitlesConvertor',
        'format': fmt,
    })


def _ensure_thumb_convert_pp(opts: dict, fmt: str):
    if 'postprocessors' not in opts:
        opts['postprocessors'] = []
    opts['postprocessors'].append({
        'key': 'FFmpegThumbnailsConvertor',
        'format': fmt,
    })


def _ensure_chapter_remove_pp(opts: dict, patterns: list[str]):
    if 'postprocessors' not in opts:
        opts['postprocessors'] = []
    opts['postprocessors'].append({
        'key': 'ModifyChapters',
        'remove_chapters_patterns': patterns,
    })


def _ensure_metadata_parser_pp(opts: dict, actions: list[str]):
    if 'postprocessors' not in opts:
        opts['postprocessors'] = []
    opts['postprocessors'].append({
        'key': 'MetadataParser',
        'actions': actions,
    })
