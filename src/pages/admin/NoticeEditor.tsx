import { useEffect, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { EditorContent, Mark, useEditor, useEditorState, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { TONES } from '../../utils/noticeFormat';
import format from '../../styles/components/NoticeFormat.module.css';
import styles from '../../styles/pages/AdminPage.module.css';

const MAX_TEXT = 5000;

// 글자색은 정해진 이름만(data-tone). 붙여넣은 글의 임의 색(style)은 받지 않는다.
const Tone = Mark.create({
  name: 'tone',
  addAttributes: () => ({ tone: { parseHTML: el => el.getAttribute('data-tone'), renderHTML: a => ({ 'data-tone': a.tone, class: TONES[a.tone] }) } }),
  parseHTML: () => [{ tag: 'span[data-tone]', getAttrs: el => (TONES[el.getAttribute('data-tone') ?? ''] ? null : false) }],
  renderHTML: ({ HTMLAttributes }) => ['span', HTMLAttributes, 0],
});

const EXTENSIONS = [
  StarterKit.configure({ code: false, codeBlock: false, blockquote: false, horizontalRule: false, strike: false, italic: false, link: false, heading: { levels: [3] } }),
  Tone,
];

const icon = (d: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d={d} /></svg>;
const TOOLS: { label: string; content: ReactNode; active: (e: Editor) => boolean; run: (e: Editor) => void }[] = [
  { label: '굵게', content: <b>B</b>, active: e => e.isActive('bold'), run: e => e.chain().focus().toggleBold().run() },
  { label: '밑줄', content: <u>U</u>, active: e => e.isActive('underline'), run: e => e.chain().focus().toggleUnderline().run() },
  { label: '소제목', content: <b>H</b>, active: e => e.isActive('heading'), run: e => e.chain().focus().toggleHeading({ level: 3 }).run() },
  { label: '글머리 목록', content: icon('M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01'), active: e => e.isActive('bulletList'), run: e => e.chain().focus().toggleBulletList().run() },
  { label: '번호 목록', content: icon('M10 6h10M10 12h10M10 18h10M4 4v4M3 18h3l-3 3h3'), active: e => e.isActive('orderedList'), run: e => e.chain().focus().toggleOrderedList().run() },
];
// 마우스로 툴바를 눌러도 쓰는 칸의 포커스·선택을 잃지 않게(누른 뒤 바로 이어 쓸 수 있다)
const keepFocus = (e: MouseEvent) => e.preventDefault();

const COLORS = [
  { label: '기본 글자색', tone: null },
  { label: '빨강 글자색', tone: 'red' },
  { label: '민트 글자색', tone: 'mint' },
];

interface Props {
  value: string; // 편집기 HTML(비어 있으면 '')
  onChange: (html: string) => void;
  editorRef: RefObject<Editor | null>; // 이미지 자리 표시를 커서 자리에 넣을 때 쓴다
  disabled?: boolean;
}

/** 관리자 공지 편집기: 툴바(굵게·밑줄·소제목·목록·글자색)와 쓰는 칸. 쓰는 칸에서 결과가 바로 보여 미리보기가 없다. */
export default function NoticeEditor({ value, onChange, editorRef, disabled = false }: Props) {
  const editor = useEditor({
    extensions: EXTENSIONS,
    content: value,
    editable: !disabled,
    editorProps: { attributes: { class: `${styles.editorBody} ${format.rich}`, role: 'textbox', 'aria-multiline': 'true', 'aria-label': '내용' } },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? '' : e.getHTML()),
  });
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      active: TOOLS.map(t => t.active(e)),
      tone: (e.getAttributes('tone').tone as string | undefined) ?? null,
      length: e.getText().length,
    }),
  });

  useEffect(() => { editorRef.current = editor; }, [editor, editorRef]);
  useEffect(() => { editor.setEditable(!disabled); }, [editor, disabled]);
  // 바깥에서 바뀐 본문(수정 시작·초기화·이미지 번호 당김)을 편집기에 맞춘다
  useEffect(() => {
    if (value !== (editor.isEmpty ? '' : editor.getHTML())) editor.commands.setContent(value, { emitUpdate: false });
  }, [editor, value]);

  return (
    <div className={styles.editor}>
      <div className={styles.editorTools} role="toolbar" aria-label="본문 서식">
        {TOOLS.map((t, i) => (
          <button key={t.label} type="button" className={styles.editorTool} aria-label={t.label} title={t.label} onMouseDown={keepFocus}
            aria-pressed={state.active[i]} disabled={disabled} onClick={() => t.run(editor)}>{t.content}</button>
        ))}
        <span className={styles.editorDivider} aria-hidden="true" />
        {COLORS.map(c => (
          <button key={c.label} type="button" className={styles.editorTool} aria-label={c.label} title={c.label} onMouseDown={keepFocus}
            aria-pressed={state.tone === c.tone} disabled={disabled}
            onClick={() => (c.tone ? editor.chain().focus().setMark('tone', { tone: c.tone }).run() : editor.chain().focus().unsetMark('tone').run())}>
            <span className={`${styles.editorSwatch} ${c.tone ? TONES[c.tone] : ''}`} aria-hidden="true">A</span>
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
      <p className={`${styles.editorCount} ${state.length > MAX_TEXT ? styles.editorOver : ''}`}>{state.length.toLocaleString()} / {MAX_TEXT.toLocaleString()}자</p>
    </div>
  );
}
