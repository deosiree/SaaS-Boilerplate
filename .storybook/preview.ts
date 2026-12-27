import type { Preview } from '@storybook/nextjs-vite';
import '../src/styles/global.css';

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    nextjs: {
      appDirectory: true, // 启用 Next.js App Router 路由模拟支持
    },
    docs: {
      toc: true, // 开启文档右侧目录导航
    },
    a11y: {
      test: 'todo', // 无障碍（a11y）检查设为待办提示而非强阻断
    },
  },
  tags: ['autodocs'],
};

export default preview;
