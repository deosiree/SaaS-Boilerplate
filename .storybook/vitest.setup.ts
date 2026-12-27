import * as a11yAddonAnnotations from '@storybook/addon-a11y/preview';
import { setProjectAnnotations } from '@storybook/nextjs-vite';
import * as projectAnnotations from './preview';

// 将 Storybook 预览与无障碍注解配置注入 Vitest 测试上下文
setProjectAnnotations([a11yAddonAnnotations, projectAnnotations]);
