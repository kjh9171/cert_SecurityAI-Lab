'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import YouTube from '@tiptap/extension-youtube';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import { Image } from '@tiptap/extension-image';

interface RichTextEditorProps {
  content: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

export default function RichTextEditor({ content, onChange, placeholder }: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-[#1a1a1a] underline hover:text-[#10b981]/70',
        },
      }),
      YouTube.configure({
        HTMLAttributes: {
          class: 'my-4 w-full aspect-video',
        },
      }),
      Table.configure({
        resizable: true,
        HTMLAttributes: {
          class: 'w-full border-collapse table-fixed my-4',
        },
      }),
      TableRow,
      TableCell,
      TableHeader,
      Image.configure({
        HTMLAttributes: {
          class: 'my-4 h-auto max-w-full',
        },
      }),
    ],
    content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-invert prose-sm max-w-none min-h-[200px] px-4 py-3 focus:outline-none',
        'data-placeholder': placeholder || '내용을 입력하세요...',
      },
    },
  });

  if (!editor) {
    return <div className="flex min-h-[200px] items-center justify-center border border-[#e2e8f0] bg-white text-[#737373]">에디터 로딩 중...</div>;
  }

  const addYouTubeVideo = () => {
    const url = prompt('YouTube URL을 입력하세요:');
    if (url) {
      editor.commands.setYoutubeVideo({ src: url });
    }
  };

  const addImage = () => {
    const url = prompt('이미지 URL을 입력하세요:');
    if (url) {
      editor.chain().focus().setImage({ src: url }).run();
    }
  };

  const setLink = () => {
    const previousUrl = editor.getAttributes('link').href;
    const url = prompt('URL을 입력하세요:', previousUrl);
    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  return (
    <div className="overflow-hidden border border-[#e2e8f0] bg-white">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-[#e2e8f0] bg-[#f3f4f6] px-3 py-2">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`p-1.5 text-xs font-bold transition ${
            editor.isActive('bold') ? 'bg-[#ececec] text-[#1a1a1a]' : 'text-[#737373] hover:bg-[#f5f5f5] hover:text-[#10b981]'
          }`}
          title="굵게"
        >
          <strong>B</strong>
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`p-1.5 text-xs font-bold transition ${
            editor.isActive('italic') ? 'bg-[#ececec] text-[#1a1a1a]' : 'text-[#737373] hover:bg-[#f5f5f5] hover:text-[#10b981]'
          }`}
          title="기울임꼴"
        >
          <em>I</em>
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={`p-1.5 text-xs font-bold transition ${
            editor.isActive('strike') ? 'bg-[#ececec] text-[#1a1a1a]' : 'text-[#737373] hover:bg-[#f5f5f5] hover:text-[#10b981]'
          }`}
          title="취소선"
        >
          <s>S</s>
        </button>
        <div className="mx-1 h-5 w-px bg-[#ececec]"></div>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`p-1.5 text-xs font-bold transition ${
            editor.isActive('heading', { level: 2 }) ? 'bg-[#ececec] text-[#1a1a1a]' : 'text-[#737373] hover:bg-[#f5f5f5] hover:text-[#10b981]'
          }`}
          title="제목"
        >
          H2
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={`p-1.5 text-xs font-bold transition ${
            editor.isActive('heading', { level: 3 }) ? 'bg-[#ececec] text-[#1a1a1a]' : 'text-[#737373] hover:bg-[#f5f5f5] hover:text-[#10b981]'
          }`}
          title="소제목"
        >
          H3
        </button>
        <div className="mx-1 h-5 w-px bg-[#ececec]"></div>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-1.5 text-xs transition ${
            editor.isActive('bulletList') ? 'bg-[#ececec] text-[#1a1a1a]' : 'text-[#737373] hover:bg-[#f5f5f5] hover:text-[#10b981]'
          }`}
          title="글머리 기호 목록"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`p-1.5 text-xs transition ${
            editor.isActive('orderedList') ? 'bg-[#ececec] text-[#1a1a1a]' : 'text-[#737373] hover:bg-[#f5f5f5] hover:text-[#10b981]'
          }`}
          title="번호 매기기 목록"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 6h13M7 12h13M7 18h13M3 6h.01M3 12h.01M3 18h.01" />
          </svg>
        </button>
        <div className="mx-1 h-5 w-px bg-[#ececec]"></div>
        <button
          type="button"
          onClick={setLink}
          className={`p-1.5 text-xs transition ${
            editor.isActive('link') ? 'bg-[#ececec] text-[#1a1a1a]' : 'text-[#737373] hover:bg-[#f5f5f5] hover:text-[#10b981]'
          }`}
          title="링크 삽입"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
          </svg>
        </button>
        <button
          type="button"
          onClick={addYouTubeVideo}
          className="p-1.5 text-xs text-[#737373] hover:bg-[#f5f5f5] hover:text-[#10b981] transition"
          title="YouTube 동영상 삽입"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
          </svg>
        </button>
        <button
          type="button"
          onClick={addImage}
          className="p-1.5 text-xs text-[#737373] hover:bg-[#f5f5f5] hover:text-[#10b981] transition"
          title="이미지 삽입 (URL)"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </button>
        <div className="mx-1 h-5 w-px bg-[#ececec]"></div>
        <button
          type="button"
          onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
          className={`p-1.5 text-xs transition ${
            editor.isActive('table') ? 'bg-[#ececec] text-[#1a1a1a]' : 'text-[#737373] hover:bg-[#f5f5f5] hover:text-[#10b981]'
          }`}
          title="표 삽입 (3x3)"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18M10 3v18" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().addColumnBefore().run()}
          className="p-1.5 text-xs text-[#737373] hover:bg-[#f5f5f5] hover:text-[#10b981] transition disabled:opacity-30"
          title="왼쪽에 열 추가"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12-5v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h14a2 2 0 012 2z" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().addRowAfter().run()}
          className="p-1.5 text-xs text-[#737373] hover:bg-[#f5f5f5] hover:text-[#10b981] transition disabled:opacity-30"
          title="아래에 행 추가"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m10-6v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h14a2 2 0 012 2z" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().deleteTable().run()}
          className="p-1.5 text-xs text-[#737373] hover:bg-[#f5f5f5] hover:text-[#10b981] transition disabled:opacity-30"
          title="표 삭제"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
        <div className="mx-1 h-5 w-px bg-[#ececec]"></div>
        <button
          type="button"
          onClick={() => editor.chain().focus().setParagraph().run()}
          className={`p-1.5 text-xs transition ${
            editor.isActive('paragraph') ? 'bg-[#ececec] text-[#1a1a1a]' : 'text-[#737373] hover:bg-[#f5f5f5] hover:text-[#10b981]'
          }`}
          title="단락"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().setBlockquote().run()}
          className={`p-1.5 text-xs transition ${
            editor.isActive('blockquote') ? 'bg-[#ececec] text-[#1a1a1a]' : 'text-[#737373] hover:bg-[#f5f5f5] hover:text-[#10b981]'
          }`}
          title="인용문"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          className="p-1.5 text-xs text-[#737373] hover:bg-[#f5f5f5] hover:text-[#10b981] transition"
          title="가로선"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
          </svg>
        </button>
      </div>

      {/* Editor Content */}
      <EditorContent editor={editor} className="bg-[#0f0f12] text-[#1a1a1a]" />
    </div>
  );
}
