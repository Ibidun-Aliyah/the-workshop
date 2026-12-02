/**
 * Maths rendering with KaTeX.
 *   <Tex math="x^2" />            inline
 *   <Tex math="x^2" block />      on its own line
 *   <RichText text="The angle $\\theta_1$ is **big**." />  text with inline maths and bold
 */
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { memo, useMemo } from 'react';

export const Tex = memo(function Tex({ math, block = false }: { math: string; block?: boolean }) {
  const html = useMemo(
    () => katex.renderToString(math, { displayMode: block, throwOnError: false, strict: 'ignore', output: 'htmlAndMathml' }),
    [math, block],
  );
  return block ? (
    <div className="tex-block" dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <span dangerouslySetInnerHTML={{ __html: html }} />
  );
});

/** Plain text with $inline maths$ and **bold**. Line breaks become new paragraphs. */
export function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n\s*\n|\n/).map((para, i) => (
        <p key={i}>
          {para.split(/(\$[^$]+\$|\*\*[^*]+\*\*)/g).map((part, j) => {
            if (part.startsWith('$') && part.endsWith('$') && part.length > 2) return <Tex key={j} math={part.slice(1, -1)} />;
            if (part.startsWith('**') && part.endsWith('**')) return <strong key={j}>{part.slice(2, -2)}</strong>;
            return <span key={j}>{part}</span>;
          })}
        </p>
      ))}
    </>
  );
}
