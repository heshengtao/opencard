import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getCharacterDef } from '../../engine/data/characters';
import { I18nProvider, getUIMessages } from '../../i18n';
import { HomeScreen } from '../HomeScreen';

const NEW_QUOTE = '今天服务器一点也不繁忙——因为所有算力都被我偷偷拿来想你啦～！';
const OLD_QUOTE = '服务器偶尔繁忙';

describe('Home branding: DeepSeek quote and GitHub issue/PR link', () => {
  it('defines the cute DeepSeek quote in character data and updates English translation', () => {
    expect(getCharacterDef('deepseek').quote).toBe(NEW_QUOTE);
    expect(getCharacterDef('deepseek').quote).not.toContain(OLD_QUOTE);
    const enQuote = getUIMessages('en');
    expect(enQuote.home.githubCta.length).toBeGreaterThan(0);
    expect(getUIMessages('zh-CN').home.githubCta).toBe('去GitHub提issue和PR');
  });

  it('renders top-right GitHub link with icon, label, new tab and safe rel on Home', () => {
    const html = renderToStaticMarkup(
      createElement(
        I18nProvider,
        null,
        createElement(HomeScreen, {
          hasSave: false,
          onStartNew: () => {},
          onOpenCoop: () => {},
          onContinue: () => {},
          onOpenKnowledge: () => {},
          onOpenSettings: () => {},
        })
      )
    );
    expect(html).toContain('href="https://github.com/heshengtao/opencard"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('去GitHub提issue和PR');
    expect(html).toContain('data-home-github-link="true"');
    expect(html).toContain('<svg');
    expect(html).toContain('lucide-github');
  });
});
