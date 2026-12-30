// src/router/index.js
import { createRouter, createWebHistory } from "vue-router";
import Home from "../views/Home.vue";

const routes = [
  {
    path: "/",
    name: "Home",
    component: Home,
  },
  {
    path: "/tools/string-to-json",
    name: "StringToJson",
    component: () => import("../views/tools/StringToJson.vue"),
  },
  // 在这里添加新的路由
  {
    path: "/tools/excel-transformer",
    name: "ExcelTransformer",
    component: () => import("../views/tools/ExcelTransformer.vue"),
  },
  {
    path: "/tools/nginx-formatter",
    name: "NginxFormatter",
    component: () => import("../views/tools/NginxFormatter.vue"), // 懒加载新组件
  },
  {
    path: "/tools/react-renderer",
    name: "ReactRenderer",
    component: () => import("../views/tools/ReactRenderer.vue"),
  },
  {
    path: "/tools/json-to-type",
    name: "JsonToType",
    component: () => import("../views/tools/JsonToType.vue"),
  },
  {
    path: "/tools/mock-data-generator",
    name: "MockDataGenerator",
    component: () => import("../views/tools/MockDataGenerator.vue"),
  },
  {
    path: "/tools/css-tailwind-converter",
    name: "CssTailwindConverter",
    component: () => import("../views/tools/CssTailwindConverter.vue"),
  },
  {
    path: "/tools/json-fixer",
    name: "JsonFixer",
    component: () => import("../views/tools/JsonFixer.vue"),
  },
  {
    path: "/tools/css-generator",
    name: "InteractiveCssGenerator",
    component: () => import("../views/tools/InteractiveCssGenerator.vue"),
  },
  {
    path: "/tools/html-renderer",
    name: "HtmlRenderer",
    component: () => import("../views/tools/HtmlRenderer.vue"),
  },
  {
    path: "/tools/log-analyzer",
    name: "LogAnalyzer",
    component: () => import("../views/tools/LogAnalyzer.vue"),
  },
  {
    path: "/tools/nginx-example",
    name: "NginxExample",
    component: () => import("../views/tools/NginxExample.vue"),
  },
  {
    path: "/tools/nginx-log-parser",
    name: "NginxLogParser",
    component: () => import("../views/tools/NginxLogParser.vue"),
  },
  {
    path: "/tools/letencrypt-certbot",
    name: "LetEncryptCertbot",
    component: () => import("../views/tools/LetEncryptCertbot.vue"),
  },
  {
    path: "/tools/markdown-preview",
    name: "MarkdownPreview",
    component: () => import("../views/tools/MarkdownPreview.vue"),
  },
  {
    path: "/tools/image-compress",
    name: "ImageCompress",
    component: () => import("../views/tools/ImageCompress.vue"),
  },
  {
  path: '/tools/cmd-formatter',
  name: 'CommandFormatter',
  component: () => import('../views/tools/BlackHelper.vue'),
  meta: { title: 'Shell 命令格式修复' }
},
  // src/router/index.js 示例
  {
    path: '/tools/mermaid',
    name: 'MermaidStudio',
    component: () => import('../views/tools/MermaidStudio.vue')
  },
  {
    path: "/tools/ico-converter",
    name: "IcoConverter",
    component: () => import("../views/tools/IcoConverter.vue"),
  },
  {
    path: "/tools/image-upscaler",
    name: "ImageUpscaler",
    component: () => import("../views/tools/ImageUpscaler.vue"),
  },
  {
    path: "/tools/background-removal",
    name: "BackgroundRemoval",
    component: () => import("../views/tools/BackgroundRemoval.vue"),
  },
  {
    path: "/tools/text-compare",
    name: "TextCompare",
    component: () => import("../views/tools/TextCompare.vue"),
  },
  {
    path: "/tools/har-analyzer",
    name: "HarAnalyzer",
    component: () => import("../views/tools/HarAnalyzer.vue"),
  },
  {
    path: "/tools/taluo",
    name: "Taluo",
    component: () => import("../views/tools/taluo/index.vue"),
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
