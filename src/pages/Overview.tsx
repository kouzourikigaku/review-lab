import { BLOCKS, FINAL, UNITS } from '../data/units.ts';
import type { Unit } from '../data/units.ts';
import { HAS_LESSON, byId, partColor, partText, unitHref } from './parts.tsx';

const H = (f: (u: Unit) => boolean) => UNITS.filter(f).reduce((a, u) => a + u.h, 0);
const bh = (b: string) => H((u) => u.b === b);
const part = (u: Unit) => u.id[0];

function H2({ children }: { children: string }) {
  return <h2 className="mt-10 border-b-2 border-studio-600 pb-1.5 text-xl font-bold">{children}</h2>;
}

export default function Overview() {
  const common = bh('A-1') + bh('B-1') + bh('B-2') + bh('C');
  const fem = H((u) => ['B3-1', 'B3-4', 'B3-9'].includes(u.id));
  const a23 = [bh('A-2'), bh('A-3')];
  const parts: ['A' | 'B' | 'C', string, string, string][] = [
    ['A', '第1部 学問・知識編', 'なぜそうなるか', '構造力学、材料、地盤、振動、水理と、土木・建築それぞれの体系'],
    ['B', '第2部 実務・照査編', '成果物をどう確かめるか', 'レビューの準備、計算書・図面の照査、FEM などの解析の照査'],
    ['C', '第3部 総合演習', '一連の業務として行う', 'レビュー、指摘、設計者との協議、意思決定者への説明'],
  ];
  return (
    <>
      <p className="text-sm text-ink-dim">全体概要</p>
      <h1 className="jp mt-1 text-2xl font-bold leading-snug sm:text-[28px]">発注者側の土木・建築技術者のための設計レビュー教育体系</h1>
      <p className="mt-3 text-[15px] leading-[1.9]">
        設計者が作成した計算書・図面・解析報告書を、根拠をもって評価できる技術者を育てるための学習体系です。目標は「自分で設計できること」ではなく、<b>「設計の成果を評価し、説明できること」</b>に置きます。
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <dl className="rounded-xl border border-studio-600 bg-studio-900 p-4 text-[15px]">
          <dt className="text-xs font-bold text-ink-dim">対象とする人</dt>
          <dd className="mt-0.5">公共・民間を問わず、発注者の立場で構造物の設計成果を受け取り、確認する技術者</dd>
          <dt className="mt-3 text-xs font-bold text-ink-dim">前提とする知識</dt>
          <dd className="mt-0.5">大学で構造力学・材料の基礎を一度学んでいること。第1部の単元は、例題を解けて習得済みと分かれば、演習だけ行って先へ進めます。</dd>
        </dl>
        <dl className="rounded-xl border border-studio-600 bg-studio-900 p-4 text-[15px]">
          <dt className="text-xs font-bold text-ink-dim">扱う範囲</dt>
          <dd className="mt-0.5">設計計算書・図面・解析報告書の評価</dd>
          <dt className="mt-3 text-xs font-bold text-ink-dim">扱わない範囲</dt>
          <dd className="mt-0.5">工事の立会・検査・検収などの品質確保(資格・講習で扱う分野)</dd>
        </dl>
      </div>

      <H2>3部の構成</H2>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {parts.map(([p, name, q, d]) => (
          <div key={p} className={`rounded-xl border border-studio-600 border-t-4 ${partColor[p]} bg-studio-900 p-3`}>
            <p className="font-bold">{name}</p>
            <p className="font-bold">{q}</p>
            <p className="mt-1 text-[13px] text-ink-dim">{d}</p>
            <p className="mt-2 text-sm text-ink-dim">
              <span className="num text-lg font-bold text-ink">{H((u) => part(u) === p)}</span> h
            </p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-sm text-ink-dim">
        標準学習時間の目安 <span className="num text-lg font-bold text-ink">{H(() => true)}</span> 時間(全単元を受けた場合)
      </p>

      <H2>単元の一覧</H2>
      <a href="#B" className="mt-3 block rounded-xl border-2 border-emerald-600 bg-emerald-600/10 px-3 py-2.5 hover:bg-emerald-600/20">
        <span className="font-bold">B シリーズの地図</span>
        <span className="ml-2 text-[13px] text-ink-dim">1 つの案件(ボックスカルバート)の成果品の、どこを各単元で見るか →</span>
      </a>
      <a href="#T" className="mt-2 block rounded-xl border-2 border-amber-500 bg-amber-500/10 px-3 py-2.5 hover:bg-amber-500/20">
        <span className="font-bold">決める練習(試作)</span>
        <span className="ml-2 text-[13px] text-ink-dim">同じ案件で起きる 14 の場面。計算書を見て、発注者として決める →</span>
      </a>
      <p className="mt-2 text-[13px] text-ink-dim">
        単元名を押すと単元ページへ移ります。<span className="rounded bg-comp px-1.5 py-0.5 text-[11px] font-bold text-white">解説</span> の付いた単元は、解説ページ(図と説明)があります。
      </p>
      {BLOCKS.map(([id, p, name, desc]) => (
        <section key={id} className={`mt-3 rounded-xl border border-studio-600 border-l-[5px] ${partColor[p]} bg-studio-900 px-3 py-2.5`}>
          <header className="flex flex-wrap items-baseline gap-x-2">
            <h3 className="font-bold">
              {id} {name}
            </h3>
            <span className="flex-1 text-[13px] text-ink-dim">{desc}</span>
            <span className="num font-bold">{bh(id)}h</span>
          </header>
          <ul className="mt-1">
            {UNITS.filter((u) => u.b === id).map((u) => (
              <li key={u.id} className="border-t border-studio-700 first:border-t-0">
                <a href={unitHref(u.id)} className="grid grid-cols-[3.2rem_1fr_2rem] gap-x-2 rounded-md px-1 py-1.5 text-sm hover:bg-studio-800 sm:grid-cols-[3.4rem_13rem_1fr_2.2rem]">
                  <span className={`text-xs font-bold ${partText[p]}`}>{u.id}</span>
                  <span className="font-bold underline decoration-studio-600 underline-offset-4">
                    {u.t}
                    {HAS_LESSON.has(u.id) && <span className="ml-1.5 rounded bg-comp px-1.5 py-0.5 align-[1px] text-[11px] text-white no-underline">解説</span>}
                  </span>
                  <span className="col-span-2 col-start-2 row-start-2 text-ink-dim sm:col-span-1 sm:col-start-3 sm:row-start-1">{u.goal}</span>
                  <span className="num col-start-3 row-start-1 text-right text-ink-dim sm:col-start-4">{u.h}h</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <H2>学び方</H2>
      <ol className="mt-3 list-decimal space-y-1 pl-6 text-[15px] leading-[1.8]">
        <li>
          <b>原理</b>:解説ページで、なぜそうなるかを図と単純なモデルで理解する
        </li>
        <li>
          <b>手計算</b>:単元ページの例題を自分で解く
        </li>
        <li>
          <b>成果物の中で見る</b>:実際の形式の計算書で、その計算がどう使われているかを確かめる
        </li>
        <li>
          <b>説明する</b>:学んだことを、ほかの人に計算書を使って説明する
        </li>
      </ol>
      <p className="mt-2 text-[15px] leading-[1.8]">第1部の各単元には、その知識を使う第2部の単元を示しています。第1部をすべて終えてから第2部に進むのではなく、関連する第2部の単元へ早めに進むと、学ぶ目的がはっきりします。</p>

      <H2>レビューの基本の視点</H2>
      <ul className="mt-3 list-disc space-y-1 pl-6 text-[15px] leading-[1.8]">
        <li>前提 → 計算 → 結論が、一本の筋でつながっているか</li>
        <li>基準の名前・版・条文が明記されているか</li>
        <li>図面・現地の状況と計算書が合っているか</li>
        <li>確認済み・未確認・推定が区別されているか</li>
      </ul>

      <H2>到達の確認</H2>
      <p className="mt-2 text-[15px] leading-[1.8]">知識テストだけでなく、次の6つの成果物で確認します。どの成果物も「確認済み・未確認・推定」を区分し、根拠資料と該当ページを記録します。</p>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-ink text-left text-white">
              <th className="px-2 py-1.5">成果物</th>
              <th className="px-2 py-1.5">主に学ぶ単元</th>
              <th className="px-2 py-1.5">評価の観点</th>
            </tr>
          </thead>
          <tbody>
            {FINAL.map(([n, ids, c]) => (
              <tr key={n} className="border-b border-studio-600 bg-studio-900 align-top">
                <td className="px-2 py-1.5 font-bold">{n}</td>
                <td className="px-2 py-1.5">
                  {ids.map((id, i) => (
                    <span key={id}>
                      {i > 0 && '、'}
                      <a className="text-comp underline" href={unitHref(id)} title={byId[id].t}>
                        {id}
                      </a>
                    </span>
                  ))}
                </td>
                <td className="px-2 py-1.5">{c}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-xs text-ink-dim">評価する人と合格の基準は、導入する組織で定めます。</p>

      <H2>受け方の例</H2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-ink text-left text-white">
              <th className="px-2 py-1.5">担当</th>
              <th className="px-2 py-1.5">受ける単元</th>
              <th className="px-2 py-1.5 text-right">時間</th>
            </tr>
          </thead>
          <tbody className="bg-studio-900">
            {[
              ['共通(全員)', 'A-1、B-1、B-2、C', `${common} h`],
              ['土木構造物が中心', '共通 + A-2 + B3-1・B3-4・B3-9', `${common + bh('A-2') + fem} h`],
              ['建築物が中心', '共通(A1-7 水理は選択)+ A-3 + B3-1・B3-4・B3-9', `${common - byId['A1-7'].h + bh('A-3') + fem} h`],
              ['解析の成果物が中心', '共通 + A-2 または A-3 + B-3 全部', `${common + Math.min(...a23) + bh('B-3')}〜${common + Math.max(...a23) + bh('B-3')} h`],
            ].map((r) => (
              <tr key={r[0]} className="border-b border-studio-600">
                <td className="px-2 py-1.5">{r[0]}</td>
                <td className="px-2 py-1.5">{r[1]}</td>
                <td className="num whitespace-nowrap px-2 py-1.5 text-right">{r[2]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-xs text-ink-dim">B3-1・B3-4・B3-9 は、FEM などの解析の成果物を受け取ることがある人の最小の組です。</p>
    </>
  );
}
