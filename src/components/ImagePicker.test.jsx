import { useRef, useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import ImagePicker from './ImagePicker';
import { buildFormData } from '../utils/contentImages';

// 답변 수정 화면과 같은 연결: 본문 + 남길 기존 이미지 + 새 파일
function Harness({ onSubmit }) {
  const [text, setText] = useState('가[이미지1]나[이미지2]다');
  const [kept, setKept] = useState([{ imageId: 11, url: 'https://s3/11' }, { imageId: 12, url: 'https://s3/12' }]);
  const [files, setFiles] = useState([]);
  const ref = useRef(null);
  return (
    <>
      <textarea aria-label="본문" ref={ref} value={text} onChange={e => setText(e.target.value)} />
      <ImagePicker files={files} onFilesChange={setFiles} kept={kept} onRemoveKept={id => setKept(k => k.filter(i => i.imageId !== id))}
        body={{ value: text, onChange: setText, textareaRef: ref }} />
      <button type="button" onClick={() => onSubmit(buildFormData({ answer: text }, files, kept.map(i => i.imageId)))}>저장</button>
    </>
  );
}

it('기존 2장 중 1번을 빼고 새 1장을 넣으면 번호가 새 순서(기존 → 새 파일)를 따른다', async () => {
  const user = userEvent.setup();
  let sent;
  render(<Harness onSubmit={f => { sent = f; }} />);
  const body = screen.getByLabelText('본문');

  await user.click(screen.getByRole('button', { name: '첨부 이미지 1 빼기' }));
  expect(body).toHaveValue('가나[이미지1]다');

  body.setSelectionRange(2, 2); // '가나' 뒤에 커서
  const file = new File(['x'], 'new.png', { type: 'image/png' });
  await user.upload(screen.getByLabelText(/이미지 첨부/), file);
  expect(body).toHaveValue('가나[이미지2][이미지1]다');

  await user.click(screen.getByRole('button', { name: '이미지 2 본문에 넣기' }));
  expect(body).toHaveValue('가나[이미지2][이미지2][이미지1]다');

  await user.click(screen.getByRole('button', { name: '저장' }));
  expect(sent.getAll('keepImageIds')).toEqual(['12']);
  expect(sent.getAll('images').map(f => f.name)).toEqual(['new.png']);
  expect(sent.get('answer')).toBe('가나[이미지2][이미지2][이미지1]다');
});

it('PC 의 이미지 파일을 내용 칸에 끌어 놓으면 첨부되고, 미리보기에서 표시 자리에 보인다', async () => {
  render(<Harness onSubmit={() => {}} />);
  const body = screen.getByLabelText('본문');
  body.setSelectionRange(1, 1); // '가' 뒤
  const file = new File(['x'], 'drop.png', { type: 'image/png' });
  fireEvent.drop(body, { dataTransfer: { files: [file], types: ['Files'] } });
  expect(body).toHaveValue('가[이미지3][이미지1]나[이미지2]다');
  expect(screen.getByRole('button', { name: '이미지 3 본문에 넣기' })).toBeInTheDocument();

  // 미리보기: 글 조각과 이미지가 본문 순서대로
  const preview = screen.getByRole('group', { name: '본문 미리보기' });
  const order = [...preview.querySelector('div').childNodes].map(n => (n.tagName === 'BUTTON' ? n.querySelector('img').alt : n.textContent));
  expect(order).toEqual(['가', '첨부 이미지 3', '첨부 이미지 1', '나', '첨부 이미지 2', '다']);
});
