import React from 'react';
import katex from 'katex';

interface MathTextProps {
  latex?: string;
  block?: boolean;
  className?: string;
}

export const MathFormula: React.FC<MathTextProps> = ({ latex = '', block = false, className = '' }) => {
  const html = React.useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode: block,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return latex;
    }
  }, [latex, block]);

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

/**
 * Renders mixed plain text and $...$ / $$...$$ inline or block LaTeX tokens safely.
 */
export const RichMathText: React.FC<{ text: string; className?: string }> = ({
  text,
  className = '',
}) => {
  const parts = React.useMemo(() => {
    const tokens: Array<{ type: 'text' | 'inline' | 'block'; value: string }> = [];
    const regex = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
      }
      if (match[1] !== undefined) {
        tokens.push({ type: 'block', value: match[1] });
      } else if (match[2] !== undefined) {
        tokens.push({ type: 'inline', value: match[2] });
      }
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < text.length) {
      tokens.push({ type: 'text', value: text.slice(lastIndex) });
    }
    return tokens;
  }, [text]);

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.type === 'text') {
          return <React.Fragment key={idx}>{part.value}</React.Fragment>;
        }
        return (
          <MathFormula
            key={idx}
            latex={part.value}
            block={part.type === 'block'}
            className={part.type === 'block' ? 'block my-2' : 'inline-block align-middle mx-0.5'}
          />
        );
      })}
    </span>
  );
};
