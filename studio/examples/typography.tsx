export function TypographyDemo() {
  return (
    <div>
      <h1 className="scroll-m-20 text-4xl font-extrabold tracking-tight text-balance">笑话税：一段荒诞的往事</h1>
      <p className="text-xl leading-7 text-muted-foreground [&:not(:first-child)]:mt-6">从前，远方有个懒惰的国王，整天躺在王座上。一天，大臣们带来一个难题：国库快空了。</p>
      <h2 className="mt-10 scroll-m-20 border-b pb-2 text-3xl font-semibold tracking-tight transition-colors first:mt-0">国王的计划</h2>
      <p className="leading-7 [&:not(:first-child)]:mt-6">
        国王苦思冥想，终于想出了一个
        <a
          href="#"
          className="font-medium text-primary underline underline-offset-4"
        >绝妙的计划</a>：向全国的笑话征税。</p>
      <blockquote className="mt-6 border-l-2 pl-6 italic">“毕竟大家都喜欢好笑话，”他说，“为这份快乐付点钱很公平。”</blockquote>
      <h3 className="mt-8 scroll-m-20 text-2xl font-semibold tracking-tight">笑话税</h3>
      <p className="leading-7 [&:not(:first-child)]:mt-6">百姓满腹牢骚，国王却坚持按以下标准收税：</p>
      <ul className="my-6 ml-6 list-disc [&>li]:mt-2">
        <li>一级双关语：5 枚金币</li>
        <li>二级笑话：10 枚金币</li>
        <li>三级妙语：20 枚金币</li>
      </ul>
      <p className="leading-7 [&:not(:first-child)]:mt-6">人们不再讲笑话，王国陷入沉寂。只有宫廷弄臣小乐不肯认输。</p>
      <h3 className="mt-8 scroll-m-20 text-2xl font-semibold tracking-tight">小乐的反抗</h3>
      <p className="leading-7 [&:not(:first-child)]:mt-6">小乐夜夜潜入城堡，把笑话藏在国王的枕下、汤里，甚至洗手间里。国王大怒，却拿他没办法。</p>
      <p className="leading-7 [&:not(:first-child)]:mt-6">一天，人们读到了小乐留下的笑话，忍不住笑了起来，越笑越停不下来。</p>
      <h3 className="mt-8 scroll-m-20 text-2xl font-semibold tracking-tight">百姓的反抗</h3>
      <p className="leading-7 [&:not(:first-child)]:mt-6">笑声让人们重振精神。大家重新讲起笑话和双关语，很快整个王国都参与其中。</p>
      <div className="my-6 w-full overflow-y-auto">
        <table className="w-full">
          <thead>
            <tr className="m-0 border-t p-0 even:bg-muted">
              <th className="border px-4 py-2 text-left font-bold [&[align=center]]:text-center [&[align=right]]:text-right">国库储备</th>
              <th className="border px-4 py-2 text-left font-bold [&[align=center]]:text-center [&[align=right]]:text-right">百姓的幸福感</th>
            </tr>
          </thead>
          <tbody>
            <tr className="m-0 border-t p-0 even:bg-muted">
              <td className="border px-4 py-2 text-left [&[align=center]]:text-center [&[align=right]]:text-right">空虚</td>
              <td className="border px-4 py-2 text-left [&[align=center]]:text-center [&[align=right]]:text-right">满溢</td>
            </tr>
            <tr className="m-0 border-t p-0 even:bg-muted">
              <td className="border px-4 py-2 text-left [&[align=center]]:text-center [&[align=right]]:text-right">适中</td>
              <td className="border px-4 py-2 text-left [&[align=center]]:text-center [&[align=right]]:text-right">满意</td>
            </tr>
            <tr className="m-0 border-t p-0 even:bg-muted">
              <td className="border px-4 py-2 text-left [&[align=center]]:text-center [&[align=right]]:text-right">充盈</td>
              <td className="border px-4 py-2 text-left [&[align=center]]:text-center [&[align=right]]:text-right">欣喜若狂</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="leading-7 [&:not(:first-child)]:mt-6">国王看到百姓如此快乐，终于承认错误，废除了笑话税。小乐成为英雄，王国从此安居乐业。</p>
      <p className="leading-7 [&:not(:first-child)]:mt-6">这则故事告诉我们：别低估笑声的力量，也别轻信糟糕的主意。</p>
    </div>
  )
}

