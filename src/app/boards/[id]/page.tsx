import { notFound } from 'next/navigation';
import { Pin, User, Reply } from 'lucide-react';

interface Props {
  params: { id: string };
}

async function getPost(id: string) {
  try {
    const res = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/public/boards/${id}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export default async function BoardPostPage({ params }: Props) {
  const post = await getPost(params.id);

  if (!post) notFound();

  return (
    <div className="min-h-screen bg-slate-950">
      <header className="border-b border-slate-800 bg-slate-900/50">
        <div className="container mx-auto px-4 py-4">
          <a href="/boards" className="text-slate-400 hover:text-white">&larr; 공지사항 목록</a>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <article className="rounded-xl border border-slate-800 bg-slate-900/50 p-8">
          <div className="flex items-center gap-2 mb-4">
            {post.isPinned && <Pin className="h-4 w-4 text-yellow-400 fill-yellow-400" />}
            <h1 className="text-2xl font-bold text-white">{post.title}</h1>
          </div>

          <div className="flex items-center gap-3 text-sm text-slate-500 mb-6">
            <span className="flex items-center gap-1"><User className="h-3 w-3" /> {post.authorName}</span>
            <span>{new Date(post.createdAt).toLocaleString('ko-KR')}</span>
          </div>

          <div className="prose prose-invert max-w-none">
            <p className="text-slate-300 whitespace-pre-wrap">{post.content}</p>
          </div>

          {post.reply && (
            <div className="mt-8 rounded-lg border border-cyan-900/30 bg-cyan-950/20 p-6">
              <div className="flex items-center gap-2 mb-3">
                <Reply className="h-5 w-5 text-cyan-400" />
                <span className="font-semibold text-cyan-400">관리자 답변</span>
              </div>
              <p className="text-slate-300 whitespace-pre-wrap">{post.reply}</p>
            </div>
          )}
        </article>
      </main>
    </div>
  );
}