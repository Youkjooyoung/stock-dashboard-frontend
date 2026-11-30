// AI 답변의 간단한 마크다운(굵게·기울임·제목·목록)만 React 요소로 바꾼다.
// HTML 문자열로 넣지 않으므로 답변에 섞인 태그는 글자로만 보인다.
const INLINE = /(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g;

function renderInline(line) {
  return line.split(INLINE).filter(Boolean).map((part, i) => {
    if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>;
    return part;
  });
}

export function renderMarkdown(text, paraClass) {
  return text.split(/\n{2,}/).map((para, i) => {
    const lines = para.split('\n').filter(l => !/^\s*(-{3,}|\*{3,})\s*$/.test(l));
    return (
      <p key={i} className={paraClass}>
        {lines.map((raw, j) => {
          const heading = /^#{1,6}\s+/.exec(raw);
          const line = (heading ? raw.slice(heading[0].length) : raw).replace(/^(\s*)[-*]\s+/, '$1• ');
          const content = renderInline(line);
          return (
            <span key={j}>
              {heading ? <strong>{content}</strong> : content}
              {j < lines.length - 1 && <br />}
            </span>
          );
        })}
      </p>
    );
  });
}
