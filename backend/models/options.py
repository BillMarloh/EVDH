"""YdlOptions 模型 — 映射 yt-dlp 全部 CLI 选项"""
from pydantic import BaseModel


class YdlOptions(BaseModel):
    """所有 yt-dlp 下载选项

    字段名尽量接近 yt-dlp 内部参数名，由 option_mapper.py 翻译。
    分为多个逻辑组，对应 UI 中的折叠面板。
    """

    # === 通用选项 ===
    ignoreerrors: bool = False
    extract_flat: bool = False
    no_playlist: bool = False
    playlist_start: int | None = None
    playlist_end: int | None = None
    playlist_items: str | None = None
    match_filters: list[str] = []
    date: str | None = None
    datebefore: str | None = None
    dateafter: str | None = None
    min_filesize: str | None = None
    max_filesize: str | None = None
    age_limit: int | None = None
    download_archive: str | None = None
    max_downloads: int | None = None
    break_on_existing: bool = False

    # === 网络选项 ===
    proxy: str | None = None
    socket_timeout: float | None = None
    source_address: str | None = None
    impersonate: str | None = None

    # === 下载选项 ===
    format: str | None = None             # -f
    format_sort: list[str] = []           # -S
    format_sort_force: bool = False
    merge_output_format: str | None = None
    video_multistreams: bool = False
    audio_multistreams: bool = False
    concurrent_fragments: int = 1
    limit_rate: str | None = None
    retries: int = 10
    fragment_retries: int = 10
    file_access_retries: int = 3
    skip_unavailable_fragments: bool = True
    keep_fragments: bool = False
    hls_use_mpegts: bool = False
    download_sections: list[str] = []
    external_downloader: str | None = None

    # === 文件系统选项 ===
    output_template: str = '%(title)s [%(id)s].%(ext)s'
    output_na_placeholder: str = 'NA'
    output_dir: str = ''
    restrict_filenames: bool = False
    windows_filenames: bool = True
    trim_filenames: int = 0
    no_overwrites: bool = False
    continue_dl: bool = True
    no_part: bool = False
    write_description: bool = False
    write_info_json: bool = False
    write_comments: bool = False

    # === 认证选项 ===
    username: str | None = None
    password: str | None = None
    twofactor: str | None = None
    netrc: bool = False
    video_password: str | None = None
    cookies: str | None = None
    cookies_from_browser: str | None = None

    # === 字幕选项 ===
    write_subs: bool = False
    write_auto_subs: bool = False
    sub_format: str = 'best'
    sub_langs: list[str] = []

    # === 缩略图选项 ===
    write_thumbnail: bool = False
    write_all_thumbnails: bool = False

    # === 网络快捷方式 ===
    write_link: bool = False
    write_url_link: bool = False
    write_webloc_link: bool = False
    write_desktop_link: bool = False

    # === 后处理选项 ===
    extract_audio: bool = False
    audio_format: str = 'best'
    audio_quality: str = '5'
    remux_video: str | None = None
    recode_video: str | None = None
    keep_video: bool = False
    embed_subs: bool = False
    embed_thumbnail: bool = False
    embed_metadata: bool = False
    embed_chapters: bool = False
    embed_info_json: bool = False
    xattrs: bool = False
    concat_playlist: str = 'never'
    fixup: str | None = None
    ffmpeg_location: str | None = None
    convert_subs: str | None = None
    convert_thumbnails: str | None = None
    split_chapters: bool = False
    remove_chapters: list[str] = []
    force_keyframes_at_cuts: bool = False
    parse_metadata: list[str] = []
    replace_in_metadata: list[str] = []

    # === SponsorBlock ===
    sponsorblock_mark: str | None = None
    sponsorblock_remove: str | None = None
    sponsorblock_chapter_title: str = 'SponsorBlock'

    # === 执行命令 ===
    exec_cmd: str | None = None
    exec_before_dl_cmd: str | None = None

    # === 高级/兼容选项 ===
    quiet: bool = False
    verbose: bool = False
    simulate: bool = False
    skip_download: bool = False
    encoding: str | None = None
    no_check_certificates: bool = False
    prefer_insecure: bool = False
    user_agent: str | None = None
    referer: str | None = None
    add_headers: dict[str, str] = {}
    sleep_requests: float | None = None
    sleep_interval: float | None = None
    max_sleep_interval: float | None = None
    sleep_subtitles: float = 0
    compat_opts: list[str] = []
    extractor_args: dict[str, dict] = {}

    # === 原始 CLI 额外参数 ===
    raw_args: list[str] = []
