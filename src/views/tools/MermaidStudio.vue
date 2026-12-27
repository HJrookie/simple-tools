
<template>
  <div class="ms-root" :class="{ 'ms-dark': uiDark, 'ms-focus': isFocusMode }">
    <!-- 顶部导航栏 -->
    <header class="ms-header">
      <div class="ms-header-left">
        <button class="ms-icon-btn" :title="sidebarCollapsed ? '展开编辑区' : '收起编辑区'" @click="sidebarCollapsed = !sidebarCollapsed">
          <MenuUnfoldOutlined v-if="sidebarCollapsed" />
          <MenuFoldOutlined v-else />
        </button>

        <div class="ms-brand">
          <span class="ms-logo">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
              <path d="M12 12l8-4.5" />
              <path d="M12 12v9" />
              <path d="M12 12L4 7.5" />
            </svg>
          </span>
          <span class="ms-brand-text">Mermaid Studio</span>
        </div>

        <Tag class="ms-type-tag" :bordered="false">{{ detectedDiagramLabel }}</Tag>

        <span v-if="renderMs !== null" class="ms-perf-badge" title="最近一次渲染耗时">
          <ThunderboltOutlined /> {{ renderMs }} ms
        </span>
      </div>

      <div class="ms-header-right">
        <div class="ms-auto-wrap">
          <span class="ms-muted-label">自动渲染</span>
          <Switch v-model:checked="autoRender" size="small" />
        </div>

        <Tooltip title="立即重新渲染 (Ctrl/Cmd + Enter)">
          <Button size="small" @click="renderDiagram(true)">
            <template #icon><ReloadOutlined :spin="isRendering" /></template>
            渲染
          </Button>
        </Tooltip>

        <Tooltip :title="uiDark ? '切换浅色界面' : '切换深色界面'">
          <Button size="small" @click="uiDark = !uiDark">
            <template #icon><BulbOutlined /></template>
          </Button>
        </Tooltip>

        <Tooltip title="导入 .mmd / .txt / .md 文件">
          <Button size="small" @click="triggerImport">
            <template #icon><CloudUploadOutlined /></template>
            导入
          </Button>
        </Tooltip>

        <Tooltip title="复制包含当前代码与配置的可分享链接">
          <Button size="small" @click="copyShareLink">
            <template #icon><ShareAltOutlined /></template>
            分享
          </Button>
        </Tooltip>

        <Dropdown placement="bottomRight" :trigger="['click']">
          <Button type="primary" size="small" class="ms-export-btn" :loading="isExporting">
            <template #icon><DownloadOutlined /></template>
            导出
            <DownOutlined style="font-size: 10px; margin-left: 4px" />
          </Button>
          <template #overlay>
            <Menu @click="handleQuickExport">
              <MenuItem key="png-2x"><FileImageOutlined /> 导出 PNG 高清（2x）</MenuItem>
              <MenuItem key="png-3x"><FileImageOutlined /> 导出 PNG 超清（3x）</MenuItem>
              <MenuItem key="svg"><FormatPainterOutlined /> 导出 SVG 矢量图</MenuItem>
              <MenuItem key="webp-2x"><FileImageOutlined /> 导出 WebP（2x）</MenuItem>
              <MenuItem key="jpg-2x"><FileImageOutlined /> 导出 JPG（2x 实底）</MenuItem>
              <MenuDivider />
              <MenuItem key="copy-png"><CopyOutlined /> 复制 PNG 图片到剪贴板</MenuItem>
              <MenuItem key="copy-svg"><CopyOutlined /> 复制 SVG 源码</MenuItem>
              <MenuItem key="mmd"><FileTextOutlined /> 下载 Mermaid 源码 (.mmd)</MenuItem>
              <MenuItem key="print"><PrinterOutlined /> 打印 / 另存为 PDF</MenuItem>
              <MenuDivider />
              <MenuItem key="modal"><SettingOutlined /> 高级导出设置...</MenuItem>
            </Menu>
          </template>
        </Dropdown>

        <Tooltip :title="isFocusMode ? '退出专注模式' : '全屏专注预览'">
          <Button size="small" @click="isFocusMode = !isFocusMode">
            <template #icon>
              <FullscreenExitOutlined v-if="isFocusMode" />
              <FullscreenOutlined v-else />
            </template>
          </Button>
        </Tooltip>
      </div>
    </header>

    <!-- 主体分栏区域 -->
    <main ref="workspaceRef" class="ms-main">
      <!-- 左侧编辑与配置栏 -->
      <aside
        v-show="!sidebarCollapsed && !isFocusMode"
        class="ms-sidebar"
        :style="{ width: sidebarWidth + 'px' }"
      >
        <!-- 选项卡 -->
        <nav class="ms-tabs">
          <button :class="['ms-tab', { active: activeTab === 'code' }]" @click="activeTab = 'code'">
            <CodeOutlined /> 代码
          </button>
          <button :class="['ms-tab', { active: activeTab === 'config' }]" @click="activeTab = 'config'">
            <SettingOutlined /> 样式与兼容
          </button>
          <button :class="['ms-tab', { active: activeTab === 'samples' }]" @click="activeTab = 'samples'">
            <AppstoreOutlined /> 模板
          </button>
          <button :class="['ms-tab', { active: activeTab === 'history' }]" @click="activeTab = 'history'">
            <HistoryOutlined /> 历史
          </button>
        </nav>

        <!-- Tab 1: 代码编辑 -->
        <div v-show="activeTab === 'code'" class="ms-tab-pane ms-code-pane">
          <div class="ms-editor-toolbar">
            <div class="ms-snippet-group">
              <button class="ms-chip-btn" title="插入矩形节点" @click="insertSnippet('Node[新节点]')">[节点]</button>
              <button class="ms-chip-btn" title="插入判断菱形" @click="insertSnippet('Check{是否通过?}')">{判断}</button>
              <button class="ms-chip-btn" title="插入连线" @click="insertSnippet(' --> ')">→ 连线</button>
              <button class="ms-chip-btn" title="插入子图" @click="insertSnippet('\nsubgraph 子模块\n  A1[步骤1] --> A2[步骤2]\nend\n')">子图</button>
            </div>
            <div class="ms-tool-actions">
              <Tooltip title="自动换行">
                <button class="ms-mini-btn" :class="{ active: editorWrap }" @click="editorWrap = !editorWrap">折行</button>
              </Tooltip>
              <Tooltip title="整理首尾空行与缩进">
                <button class="ms-mini-btn" @click="formatCode">整理</button>
              </Tooltip>
              <Tooltip title="保存当前版本到历史">
                <button class="ms-mini-btn" @click="saveSnapshot(true)"><SaveOutlined /></button>
              </Tooltip>
              <Tooltip title="复制代码">
                <button class="ms-mini-btn" @click="copyText(code, '已复制 Mermaid 代码')"><CopyOutlined /></button>
              </Tooltip>
            </div>
          </div>

          <div class="ms-editor-box" @keydown="onEditorKeydown">
            <Codemirror
              v-model="code"
              placeholder="在此输入 Mermaid 图表代码..."
              :style="{ height: '100%', fontSize: '13.5px' }"
              :autofocus="false"
              :indent-with-tab="true"
              :tab-size="2"
              :extensions="cmExtensions"
              @ready="handleEditorReady"
            />
          </div>

          <!-- 错误提示区 -->
          <div v-if="renderError" class="ms-error-panel">
            <div class="ms-error-title">
              <ExclamationCircleOutlined />
              <span>语法解析错误{{ renderErrorLine ? `（约第 ${renderErrorLine} 行）` : '' }}，画布已保留上次有效渲染</span>
            </div>
            <pre class="ms-error-msg">{{ renderError }}</pre>
          </div>

          <!-- 底部快捷模板抽屉 -->
          <div class="ms-quick-samples">
            <div class="ms-qs-header" @click="quickSamplesOpen = !quickSamplesOpen">
              <span><AppstoreOutlined /> 常用图表快速切换</span>
              <span class="ms-qs-arrow">{{ quickSamplesOpen ? '收起' : '展开' }}</span>
            </div>
            <div v-show="quickSamplesOpen" class="ms-qs-grid">
              <button
                v-for="item in SAMPLES"
                :key="item.key"
                class="ms-qs-btn"
                :class="{ active: currentSampleKey === item.key }"
                @click="applySample(item)"
              >
                {{ item.shortTitle }}
              </button>
            </div>
          </div>
        </div>

        <!-- Tab 2: 样式、背景与兼容性 -->
        <div v-show="activeTab === 'config'" class="ms-tab-pane ms-scroll-pane">
          <section class="ms-cfg-section">
            <h4 class="ms-cfg-title"><FormatPainterOutlined /> 视觉主题预设</h4>
            <div class="ms-theme-grid">
              <button
                v-for="t in THEMES"
                :key="t.key"
                class="ms-theme-card"
                :class="{ active: config.themeKey === t.key }"
                @click="config.themeKey = t.key"
              >
                <span class="ms-theme-swatches">
                  <i :style="{ background: t.previewBg, border: '1px solid rgba(0,0,0,0.1)' }"></i>
                  <i :style="{ background: t.primary }"></i>
                  <i :style="{ background: t.border }"></i>
                </span>
                <span class="ms-theme-name">{{ t.name }}</span>
              </button>
            </div>
          </section>

          <section class="ms-cfg-section">
            <h4 class="ms-cfg-title"><BgColorsOutlined /> 画布背景场景</h4>
            <div class="ms-bg-grid">
              <button
                v-for="b in BACKGROUNDS"
                :key="b.key"
                class="ms-bg-card"
                :class="{ active: config.bgKey === b.key }"
                @click="config.bgKey = b.key"
              >
                <span class="ms-bg-preview" :style="getBgThumbStyle(b)"></span>
                <span class="ms-bg-name">{{ b.name }}</span>
              </button>
            </div>
            <div class="ms-cfg-row" style="margin-top: 10px">
              <span>导出图片时包含当前背景</span>
              <Switch v-model:checked="config.exportWithBg" size="small" />
            </div>
          </section>

          <section class="ms-cfg-section">
            <h4 class="ms-cfg-title"><EditOutlined /> 绘制风格与布局</h4>
            <div class="ms-cfg-row">
              <span>绘制质感</span>
              <RadioGroup v-model:value="config.look" size="small" button-style="solid">
                <RadioButton value="classic">经典矢量</RadioButton>
                <RadioButton value="handDrawn">手绘草稿</RadioButton>
              </RadioGroup>
            </div>

            <div class="ms-cfg-row">
              <span>流程图方向</span>
              <div class="ms-dir-btns">
                <button v-for="d in ['TD', 'LR', 'BT', 'RL']" :key="d" class="ms-mini-btn" @click="switchDirection(d)">
                  {{ d }}
                </button>
              </div>
            </div>

            <div class="ms-cfg-row">
              <span>连线曲率</span>
              <Select v-model:value="config.curve" size="small" style="width: 132px">
                <SelectOption value="basis">平滑曲线 (basis)</SelectOption>
                <SelectOption value="linear">折线直线 (linear)</SelectOption>
                <SelectOption value="stepBefore">阶梯 (stepBefore)</SelectOption>
                <SelectOption value="stepAfter">阶梯 (stepAfter)</SelectOption>
                <SelectOption value="monotoneY">单调曲线</SelectOption>
              </Select>
            </div>

            <div class="ms-cfg-slider">
              <div class="ms-slider-head">
                <span>字体大小</span>
                <span>{{ config.fontSize }} px</span>
              </div>
              <Slider v-model:value="config.fontSize" :min="12" :max="22" :step="1" />
            </div>

            <div class="ms-cfg-slider">
              <div class="ms-slider-head">
                <span>节点间距 / 层级间距</span>
                <span>{{ config.nodeSpacing }} / {{ config.rankSpacing }}</span>
              </div>
              <div style="display: flex; gap: 10px">
                <Slider v-model:value="config.nodeSpacing" :min="20" :max="100" style="flex: 1" />
                <Slider v-model:value="config.rankSpacing" :min="25" :max="120" style="flex: 1" />
              </div>
            </div>

            <div class="ms-cfg-slider">
              <div class="ms-slider-head">
                <span>导出安全留白（防裁切）</span>
                <span>{{ config.exportPadding }} px</span>
              </div>
              <Slider v-model:value="config.exportPadding" :min="8" :max="96" :step="4" />
            </div>
          </section>

          <section class="ms-cfg-section ms-compat-box">
            <h4 class="ms-cfg-title"><WarningOutlined /> 兼容与导出一致性</h4>
            <div class="ms-cfg-row">
              <span>文本渲染引擎</span>
              <RadioGroup v-model:value="config.htmlLabels" size="small" button-style="solid">
                <RadioButton :value="true">富文本</RadioButton>
                <RadioButton :value="false">纯 SVG</RadioButton>
              </RadioGroup>
            </div>
            <p class="ms-hint">
              <b>富文本模式</b>支持更美观的中文自动换行与 Emoji；若在 Safari 或 Figma/AI 中导出文字异常，一键切换至<b>纯 SVG 模式</b>即可获得 100% 矢量兼容。
            </p>
            <div class="ms-cfg-row" style="margin-top: 8px">
              <span>默认导出清晰度</span>
              <RadioGroup v-model:value="config.exportScale" size="small">
                <RadioButton :value="1">1x</RadioButton>
                <RadioButton :value="2">2x</RadioButton>
                <RadioButton :value="3">3x</RadioButton>
                <RadioButton :value="4">4x</RadioButton>
              </RadioGroup>
            </div>
          </section>

          <section class="ms-cfg-section">
            <h4 class="ms-cfg-title">自定义字体栈</h4>
            <Input v-model:value="config.fontFamily" size="small" placeholder="留空使用默认跨平台中文与 Emoji 字体栈" />
          </section>

          <section class="ms-cfg-section">
            <div class="ms-cfg-row" style="margin-bottom: 6px">
              <h4 class="ms-cfg-title" style="margin: 0">高级 JSON 配置覆写</h4>
              <Button size="small" type="link" @click="rawJsonText = '{}'">重置</Button>
            </div>
            <ATextarea
              v-model:value="rawJsonText"
              :rows="4"
              placeholder='例如：{"flowchart":{"wrappingWidth":300}}'
              style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px"
            />
            <div v-if="rawJsonError" class="ms-inline-error">{{ rawJsonError }}</div>
          </section>
        </div>

        <!-- Tab 3: 模板示例 -->
        <div v-show="activeTab === 'samples'" class="ms-tab-pane ms-scroll-pane">
          <div class="ms-sample-list">
            <div
              v-for="item in SAMPLES"
              :key="item.key"
              class="ms-sample-card"
              :class="{ active: currentSampleKey === item.key }"
              @click="applySample(item)"
            >
              <div class="ms-sample-head">
                <span class="ms-sample-title">{{ item.title }}</span>
                <Tag :bordered="false" size="small">{{ item.category }}</Tag>
              </div>
              <p class="ms-sample-desc">{{ item.desc }}</p>
            </div>
          </div>
        </div>

        <!-- Tab 4: 历史记录 -->
        <div v-show="activeTab === 'history'" class="ms-tab-pane ms-scroll-pane">
          <div class="ms-history-actions">
            <Button type="primary" size="small" block @click="saveSnapshot(true)">
              <template #icon><PlusOutlined /></template>
              保存当前代码为快照
            </Button>
          </div>
          <div v-if="historyList.length === 0" style="padding: 36px 0">
            <Empty description="暂无历史快照" :image-style="{ height: '48px' }" />
          </div>
          <div v-else class="ms-history-list">
            <div v-for="h in historyList" :key="h.id" class="ms-history-item">
              <div class="ms-history-info" @click="restoreSnapshot(h)">
                <div class="ms-history-name">
                  <Tag :bordered="false">{{ h.type }}</Tag>
                  <span>{{ h.timeLabel }}</span>
                </div>
                <div class="ms-history-preview">{{ h.preview }}</div>
              </div>
              <button class="ms-del-btn" title="删除" @click.stop="deleteSnapshot(h.id)">
                <DeleteOutlined />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <!-- 可拖拽分割线 -->
      <div
        v-show="!sidebarCollapsed && !isFocusMode"
        class="ms-resizer"
        title="拖拽调整编辑区宽度"
        @mousedown="startResize"
      >
        <span class="ms-resizer-bar"></span>
      </div>

      <!-- 右侧交互画布 -->
      <section
        ref="canvasWrapRef"
        class="ms-canvas-wrap"
        :class="['ms-bg-' + config.bgKey, { dragging: isPanning }]"
        :style="canvasCustomBgStyle"
        @mousedown="onCanvasMouseDown"
        @wheel.prevent="onCanvasWheel"
        @dblclick="fitToView"
      >
        <!-- 左上角状态浮标 -->
        <div class="ms-canvas-hud-left" @mousedown.stop>
          <div class="ms-hud-pill">
            <span
              class="ms-status-dot"
              :class="{
                ok: !renderError && !isRendering,
                loading: isRendering,
                err: !!renderError
              }"
            ></span>
            <span v-if="isRendering">正在渲染...</span>
            <span v-else-if="renderError" class="ms-hud-err-text" @click="activeTab = 'code'; sidebarCollapsed = false">
              语法错误（已保留上次画面）
            </span>
            <span v-else>渲染同步</span>

            <span v-if="svgSize.width > 0" class="ms-hud-dim">
              {{ Math.round(svgSize.width) }} × {{ Math.round(svgSize.height) }}
            </span>
          </div>

          <div v-if="!config.htmlLabels" class="ms-hud-pill ms-hud-compat">
            <CheckCircleOutlined /> 纯 SVG 兼容模式
          </div>
        </div>

        <!-- 右上角缩放控制 -->
        <div class="ms-canvas-hud-right" @mousedown.stop>
          <div class="ms-hud-pill ms-zoom-group">
            <Tooltip title="缩小">
              <button class="ms-hud-btn" @click="zoomBy(0.8)"><ZoomOutOutlined /></button>
            </Tooltip>
            <button class="ms-zoom-val" title="点击重置为 100%" @click="resetZoom">
              {{ Math.round(view.scale * 100) }}%
            </button>
            <Tooltip title="放大">
              <button class="ms-hud-btn" @click="zoomBy(1.25)"><ZoomInOutlined /></button>
            </Tooltip>
            <span class="ms-hud-divider"></span>
            <Tooltip title="自适应画布大小 (双击空白处)">
              <button class="ms-hud-btn" @click="fitToView"><AimOutlined /></button>
            </Tooltip>
          </div>
        </div>

        <!-- SVG 平移缩放舞台 -->
        <div class="ms-canvas-stage" :style="stageTransformStyle">
          <div ref="svgStageRef" class="ms-svg-mount"></div>
        </div>

        <!-- 底部空状态 -->
        <div v-if="!hasRenderedSvg && !isRendering" class="ms-canvas-empty">
          <Empty description="输入 Mermaid 代码即可实时生成图表" />
        </div>

        <!-- 底部悬浮工具栏 -->
        <div class="ms-floating-bar" @mousedown.stop>
          <div class="ms-fb-themes" title="快速切换视觉主题">
            <button
              v-for="t in THEMES"
              :key="t.key"
              class="ms-fb-dot"
              :class="{ active: config.themeKey === t.key }"
              :style="{ background: t.primary }"
              :title="t.name"
              @click="config.themeKey = t.key"
            ></button>
          </div>

          <span class="ms-hud-divider"></span>

          <Popover placement="top" trigger="click">
            <template #content>
              <div class="ms-pop-bgs">
                <button
                  v-for="b in BACKGROUNDS"
                  :key="b.key"
                  class="ms-pop-bg-btn"
                  :class="{ active: config.bgKey === b.key }"
                  @click="config.bgKey = b.key"
                >
                  <span class="ms-pop-bg-swatch" :style="getBgThumbStyle(b)"></span>
                  <span>{{ b.name }}</span>
                </button>
              </div>
            </template>
            <Tooltip title="切换画布背景场景">
              <button class="ms-fb-btn">
                <BgColorsOutlined />
                <span>{{ currentBg.name }}</span>
              </button>
            </Tooltip>
          </Popover>

          <Tooltip :title="config.look === 'handDrawn' ? '切回经典矢量' : '切换为手绘风格'">
            <button class="ms-fb-btn" :class="{ active: config.look === 'handDrawn' }" @click="toggleHandDrawn">
              <EditOutlined />
              <span>{{ config.look === 'handDrawn' ? '手绘' : '矢量' }}</span>
            </button>
          </Tooltip>

          <Tooltip title="切换富文本/纯SVG兼容模式">
            <button class="ms-fb-btn" :class="{ active: !config.htmlLabels }" @click="config.htmlLabels = !config.htmlLabels">
              <SwapOutlined />
              <span>{{ config.htmlLabels ? '富文本' : '纯SVG' }}</span>
            </button>
          </Tooltip>

          <span class="ms-hud-divider"></span>

          <Tooltip title="一键复制高清 PNG 到剪贴板">
            <button class="ms-fb-btn" @click="copyPngToClipboard">
              <CopyOutlined />
              <span>复制图</span>
            </button>
          </Tooltip>

          <button class="ms-fb-btn primary" @click="openExportModal">
            <DownloadOutlined />
            <span>导出图片</span>
          </button>
        </div>

        <!-- 操作提示小角标 -->
        <div class="ms-canvas-tip">拖拽移动 · 滚轮缩放 · 双击自适应</div>
      </section>
    </main>

    <!-- 高级导出设置弹窗 -->
    <Modal
      v-model:open="exportModalOpen"
      title="导出图表"
      :width="480"
      ok-text="立即导出"
      cancel-text="取消"
      :confirm-loading="isExporting"
      @ok="executeModalExport"
    >
      <div class="ms-export-modal">
        <div class="ms-em-row">
          <span class="ms-em-label">导出格式</span>
          <RadioGroup v-model:value="exportOpts.format" button-style="solid" size="small">
            <RadioButton value="png">PNG</RadioButton>
            <RadioButton value="svg">SVG 矢量</RadioButton>
            <RadioButton value="webp">WebP</RadioButton>
            <RadioButton value="jpg">JPG</RadioButton>
          </RadioGroup>
        </div>

        <div v-if="exportOpts.format !== 'svg'" class="ms-em-row">
          <span class="ms-em-label">分辨率倍率</span>
          <RadioGroup v-model:value="exportOpts.scale" size="small">
            <RadioButton :value="1">1x 标准</RadioButton>
            <RadioButton :value="2">2x 高清</RadioButton>
            <RadioButton :value="3">3x 超清</RadioButton>
            <RadioButton :value="4">4x 印刷</RadioButton>
          </RadioGroup>
        </div>

        <div v-if="exportOpts.format === 'webp' || exportOpts.format === 'jpg'" class="ms-em-row">
          <span class="ms-em-label">画质 ({{ Math.round(exportOpts.quality * 100) }}%)</span>
          <Slider v-model:value="exportOpts.quality" :min="0.5" :max="1" :step="0.02" style="width: 220px" />
        </div>

        <div class="ms-em-row">
          <span class="ms-em-label">包含背景场景</span>
          <div style="display: flex; align-items: center; gap: 8px">
            <Switch v-model:checked="exportOpts.withBg" :disabled="exportOpts.format === 'jpg'" size="small" />
            <span class="ms-em-sub">
              {{ exportOpts.format === 'jpg' ? 'JPG 不支持透明，将自动使用实底' : `当前：${currentBg.name}` }}
            </span>
          </div>
        </div>

        <div class="ms-em-row">
          <span class="ms-em-label">四周安全留白</span>
          <div style="display: flex; align-items: center; gap: 10px">
            <Slider v-model:value="exportOpts.padding" :min="0" :max="96" :step="4" style="width: 180px" />
            <span class="ms-em-sub">{{ exportOpts.padding }} px</span>
          </div>
        </div>

        <div class="ms-em-row">
          <span class="ms-em-label">文件名</span>
          <Input v-model:value="exportOpts.filename" size="small" :suffix="'.' + exportOpts.format" style="width: 240px" />
        </div>

        <div class="ms-em-summary">
          <div>
            预计输出尺寸：
            <b>{{ estimatedExportDim.w }} × {{ estimatedExportDim.h }} px</b>
            <span v-if="estimatedExportDim.clamped" class="ms-inline-error" style="margin-left: 6px">
              （已按浏览器上限自动等比限幅）
            </span>
          </div>
          <div class="ms-em-compat-note">
            <InfoCircleOutlined />
            <span v-if="config.htmlLabels">
              当前为<b>富文本模式</b>。若在 Safari 或旧浏览器导出空白/报错，请
              <a @click="switchToCompatibleSvgMode">一键切至纯 SVG 兼容模式</a>。
            </span>
            <span v-else>
              当前为<b>纯 SVG 兼容模式</b>，导出的矢量图与位图在全平台高度一致。
            </span>
          </div>
        </div>
      </div>
    </Modal>

    <!-- 隐藏的文件导入控件 -->
    <input ref="fileInputRef" type="file" accept=".mmd,.txt,.md,.mermaid" style="display: none" @change="onFileImported" />
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import mermaid from 'mermaid'
import { saveAs } from 'file-saver'
import { Codemirror } from 'vue-codemirror'
import { markdown } from '@codemirror/lang-markdown'
import { oneDark } from '@codemirror/theme-one-dark'
import { EditorView } from '@codemirror/view'
import {
  Button,
  Tooltip,
  Dropdown,
  Menu,
  Slider,
  Switch,
  Radio,
  Input,
  Modal,
  Tag,
  Popover,
  Select,
  Empty,
  message
} from 'ant-design-vue'
import {
  CodeOutlined,
  SettingOutlined,
  AppstoreOutlined,
  HistoryOutlined,
  DownloadOutlined,
  CopyOutlined,
  ShareAltOutlined,
  FullscreenOutlined,
  FullscreenExitOutlined,
  ZoomInOutlined,
  ZoomOutOutlined,
  AimOutlined,
  ReloadOutlined,
  FormatPainterOutlined,
  CloudUploadOutlined,
  ThunderboltOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  BgColorsOutlined,
  SaveOutlined,
  DeleteOutlined,
  PlusOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  FileImageOutlined,
  FileTextOutlined,
  SwapOutlined,
  PrinterOutlined,
  DownOutlined,
  InfoCircleOutlined,
  BulbOutlined,
  EditOutlined,
  WarningOutlined
} from '@ant-design/icons-vue'

const MenuItem = Menu.Item
const MenuDivider = Menu.Divider
const RadioGroup = Radio.Group
const RadioButton = Radio.Button
const SelectOption = Select.Option
const ATextarea = Input.TextArea

/* ---------------- 常量：字体、主题、背景、示例 ---------------- */
const STORAGE_KEY = 'mermaid_studio_state_v1'
const HISTORY_KEY = 'mermaid_studio_history_v1'
const DEFAULT_FONT_STACK =
  "'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans SC', 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"

const THEMES = [
  {
    key: 'classic',
    name: '经典简约',
    dark: false,
    previewBg: '#f8fafc',
    primary: '#4f46e5',
    border: '#334155',
    vars: {
      background: 'transparent',
      primaryColor: '#ffffff',
      primaryTextColor: '#1e293b',
      primaryBorderColor: '#334155',
      lineColor: '#334155',
      secondaryColor: '#f1f5f9',
      secondaryTextColor: '#1e293b',
      secondaryBorderColor: '#64748b',
      tertiaryColor: '#f8fafc',
      tertiaryTextColor: '#334155',
      tertiaryBorderColor: '#94a3b8',
      edgeLabelBackground: '#e2e8f0',
      clusterBkg: '#f8fafc',
      clusterBorder: '#cbd5e1',
      titleColor: '#0f172a',
      actorBkg: '#f8fafc',
      actorBorder: '#334155',
      actorTextColor: '#0f172a',
      signalColor: '#334155',
      signalTextColor: '#1e293b',
      noteBkgColor: '#fef9c3',
      noteBorderColor: '#eab308',
      noteTextColor: '#422006'
    }
  },
  {
    key: 'indigo',
    name: '科技靛蓝',
    dark: false,
    previewBg: '#eef2ff',
    primary: '#6366f1',
    border: '#4338ca',
    vars: {
      background: 'transparent',
      primaryColor: '#eef2ff',
      primaryTextColor: '#1e1b4b',
      primaryBorderColor: '#6366f1',
      lineColor: '#4f46e5',
      secondaryColor: '#e0e7ff',
      secondaryTextColor: '#312e81',
      secondaryBorderColor: '#818cf8',
      tertiaryColor: '#f5f3ff',
      tertiaryTextColor: '#3730a3',
      tertiaryBorderColor: '#a5b4fc',
      edgeLabelBackground: '#e0e7ff',
      clusterBkg: '#f5f7ff',
      clusterBorder: '#c7d2fe',
      titleColor: '#1e1b4b',
      actorBkg: '#eef2ff',
      actorBorder: '#4f46e5',
      actorTextColor: '#1e1b4b',
      noteBkgColor: '#fef3c7',
      noteBorderColor: '#f59e0b',
      noteTextColor: '#78350f'
    }
  },
  {
    key: 'emerald',
    name: '森林翠绿',
    dark: false,
    previewBg: '#ecfdf5',
    primary: '#10b981',
    border: '#047857',
    vars: {
      background: 'transparent',
      primaryColor: '#ecfdf5',
      primaryTextColor: '#064e3b',
      primaryBorderColor: '#10b981',
      lineColor: '#059669',
      secondaryColor: '#d1fae5',
      secondaryTextColor: '#065f46',
      secondaryBorderColor: '#34d399',
      tertiaryColor: '#f0fdf4',
      tertiaryTextColor: '#14532d',
      tertiaryBorderColor: '#86efac',
      edgeLabelBackground: '#dcfce7',
      clusterBkg: '#f0fdf4',
      clusterBorder: '#a7f3d0',
      titleColor: '#064e3b',
      actorBkg: '#ecfdf5',
      actorBorder: '#059669',
      actorTextColor: '#064e3b',
      noteBkgColor: '#fef9c3',
      noteBorderColor: '#ca8a04',
      noteTextColor: '#422006'
    }
  },
  {
    key: 'ocean',
    name: '蔚蓝极客',
    dark: false,
    previewBg: '#e0f2fe',
    primary: '#0284c7',
    border: '#0369a1',
    vars: {
      background: 'transparent',
      primaryColor: '#f0f9ff',
      primaryTextColor: '#0c4a6e',
      primaryBorderColor: '#0284c7',
      lineColor: '#0369a1',
      secondaryColor: '#e0f2fe',
      secondaryTextColor: '#075985',
      secondaryBorderColor: '#38bdf8',
      tertiaryColor: '#ecfeff',
      tertiaryTextColor: '#155e75',
      tertiaryBorderColor: '#67e8f9',
      edgeLabelBackground: '#e0f2fe',
      clusterBkg: '#f0f9ff',
      clusterBorder: '#bae6fd',
      titleColor: '#0c4a6e',
      actorBkg: '#f0f9ff',
      actorBorder: '#0284c7',
      actorTextColor: '#0c4a6e'
    }
  },
  {
    key: 'warm',
    name: '暖阳纸感',
    dark: false,
    previewBg: '#fffbeb',
    primary: '#d97706',
    border: '#92400e',
    vars: {
      background: 'transparent',
      primaryColor: '#fffbeb',
      primaryTextColor: '#451a03',
      primaryBorderColor: '#d97706',
      lineColor: '#92400e',
      secondaryColor: '#fef3c7',
      secondaryTextColor: '#78350f',
      secondaryBorderColor: '#f59e0b',
      tertiaryColor: '#fafaf9',
      tertiaryTextColor: '#44403c',
      tertiaryBorderColor: '#a8a29e',
      edgeLabelBackground: '#fde68a',
      clusterBkg: '#fdf8f0',
      clusterBorder: '#fcd34d',
      titleColor: '#451a03',
      actorBkg: '#fffbeb',
      actorBorder: '#b45309',
      actorTextColor: '#451a03'
    }
  },
  {
    key: 'rose',
    name: '樱粉创意',
    dark: false,
    previewBg: '#fff1f2',
    primary: '#e11d48',
    border: '#be123c',
    vars: {
      background: 'transparent',
      primaryColor: '#fff1f2',
      primaryTextColor: '#4c0519',
      primaryBorderColor: '#f43f5e',
      lineColor: '#e11d48',
      secondaryColor: '#ffe4e6',
      secondaryTextColor: '#881337',
      secondaryBorderColor: '#fb7185',
      tertiaryColor: '#fdf2f8',
      tertiaryTextColor: '#831843',
      tertiaryBorderColor: '#f9a8d4',
      edgeLabelBackground: '#ffe4e6',
      clusterBkg: '#fff5f6',
      clusterBorder: '#fecdd3',
      titleColor: '#4c0519',
      actorBkg: '#fff1f2',
      actorBorder: '#e11d48',
      actorTextColor: '#4c0519'
    }
  },
  {
    key: 'neutral',
    name: '学术黑白',
    dark: false,
    previewBg: '#f4f4f5',
    primary: '#18181b',
    border: '#27272a',
    vars: {
      background: 'transparent',
      primaryColor: '#ffffff',
      primaryTextColor: '#18181b',
      primaryBorderColor: '#18181b',
      lineColor: '#27272a',
      secondaryColor: '#f4f4f5',
      secondaryTextColor: '#18181b',
      secondaryBorderColor: '#52525b',
      tertiaryColor: '#fafafa',
      tertiaryTextColor: '#27272a',
      tertiaryBorderColor: '#71717a',
      edgeLabelBackground: '#e4e4e7',
      clusterBkg: '#fafafa',
      clusterBorder: '#a1a1aa',
      titleColor: '#09090b',
      actorBkg: '#ffffff',
      actorBorder: '#18181b',
      actorTextColor: '#09090b'
    }
  },
  {
    key: 'cyber',
    name: '暗夜极客',
    dark: true,
    previewBg: '#0f172a',
    primary: '#38bdf8',
    border: '#38bdf8',
    vars: {
      background: 'transparent',
      darkMode: true,
      primaryColor: '#1e293b',
      primaryTextColor: '#f1f5f9',
      primaryBorderColor: '#38bdf8',
      lineColor: '#64748b',
      secondaryColor: '#0f172a',
      secondaryTextColor: '#e2e8f0',
      secondaryBorderColor: '#818cf8',
      tertiaryColor: '#1e1b4b',
      tertiaryTextColor: '#e0e7ff',
      tertiaryBorderColor: '#a78bfa',
      textColor: '#f1f5f9',
      edgeLabelBackground: '#1e293b',
      clusterBkg: '#0f172a',
      clusterBorder: '#475569',
      titleColor: '#f8fafc',
      actorBkg: '#1e293b',
      actorBorder: '#38bdf8',
      actorTextColor: '#f8fafc',
      signalColor: '#94a3b8',
      signalTextColor: '#f1f5f9',
      noteBkgColor: '#312e81',
      noteBorderColor: '#818cf8',
      noteTextColor: '#e0e7ff'
    }
  }
]

const BACKGROUNDS = [
  { key: 'dots', name: '点阵网格', type: 'dots', solid: '#fcfcfd', dotColor: '#d9dee7' },
  { key: 'grid', name: '极细方格', type: 'grid', solid: '#ffffff', lineColor: '#e5e7eb' },
  { key: 'white', name: '纯白画布', type: 'solid', solid: '#ffffff' },
  { key: 'paper', name: '暖阳信纸', type: 'dots', solid: '#fbf7ee', dotColor: '#dfd3b8' },
  { key: 'aurora', name: '极光渐变', type: 'gradient', solid: '#eef2ff', gradStart: '#eef2ff', gradMid: '#f5f3ff', gradEnd: '#ecfeff' },
  { key: 'slate', name: '柔雾青灰', type: 'solid', solid: '#f1f5f9' },
  { key: 'blueprint', name: '暗夜蓝图', type: 'blueprint', solid: '#0c192c', lineColor: 'rgba(56,189,248,0.16)' },
  { key: 'transparent', name: '透明棋盘', type: 'checker', solid: '#ffffff' }
]

const SAMPLES = [
  {
    key: 'aws-decision',
    shortTitle: '流程图(决策)',
    title: 'AWS $200 额度 EC2 选型决策图',
    category: 'Flowchart',
    desc: '带 Emoji 与长文本换行的完整中文决策流程图示例',
    code: `flowchart TD
    Start["💰 拥有 $200 AWS 免费新手额度 (最长 6 个月有效期)"]
    Start --> Choice{"🎯 你的核心业务与运行需求是什么?"}

    Choice -->|"⏰ 需 7×24 小时长效常驻 (撑满 6 个月 / 4,320 小时)"| S1["方案一：极限耐力长跑型"]
    Choice -->|"🚀 需中短期高并发/大项目编译 (跑 1~4 周)"| S2["方案二：高性能算力突击型"]
    Choice -->|"⚡ 需极致算力压测 / 48 小时极速交付"| S3["方案三：暴力巨无霸型"]
    Choice -->|"🤖 需跑 AI 绘图 / LLM 大模型微调"| S4["方案四：GPU 独显加速型"]
    Choice -->|"☸️ 需学习微服务 / 容器编排实验"| S5["方案五：多节点高可用集群型"]

    S1 --> S1_Res["💡 推荐：t4g.medium (2核 4G ARM, $0.0336/h)<br/>• 6 个月总计：$145.15<br/>• 剩余赠金：$54.85<br/>• 结论：2核4G 24小时不关机稳跑半年！"]
    S2 --> S2_Res["💡 推荐：c7i-flex.xlarge (4核 8G) 或 t4g.xlarge (4核 16G)<br/>• 4核16G 单价 $0.1344/h<br/>• 跑满整整 1 个月 (720h) 仅花费 $96.77<br/>• 剩余超 $100 额度！"]
    S3 --> S3_Res["💡 推荐：c7i-flex.4xlarge (16核32G) / c7i-flex.8xlarge<br/>• 16核32G 单价 $0.6783/h，可连续狂跑 12 天<br/>• 32核64G 单价 $1.3566/h，可连续狂跑 6 天 (147h)！"]
    S4 --> S4_Res["💡 推荐：g4dn.xlarge (4核 16G + NVIDIA T4 16G显存)<br/>• 单价 $0.526/h<br/>• $200 赠金可连续开机 380 小时 (约 15.8 天)<br/>• 需在 Service Quotas 申请解除 GPU 0 配额"]
    S5 --> S5_Res["💡 推荐：3台 t4g.small 组成 K8s 集群 (总计 6核6G)<br/>• 机器+2个额外 IPv4 总计 $0.0604/h<br/>• 可连续稳定并网运行 3,311 小时 (约 4.6 个月！)"]`
  },
  {
    key: 'sequence',
    shortTitle: '时序图',
    title: '用户登录与 Token 续期时序图',
    category: 'Sequence',
    desc: '展示前后端、网关与 Redis 的完整鉴权交互流程',
    code: `sequenceDiagram
    autonumber
    participant U as 浏览器客户端
    participant G as API 网关
    participant A as 认证服务
    participant R as Redis 缓存

    U->>G: POST /api/login (账密)
    G->>A: 转发登录请求
    A->>R: 写入 RefreshToken (TTL 7d)
    A-->>U: 返回 AccessToken + RefreshToken

    Note over U,G: 2 小时后 AccessToken 过期
    U->>G: GET /api/profile (携带旧 Token)
    G-->>U: 401 Token Expired
    U->>A: POST /api/refresh (RefreshToken)
    A->>R: 校验有效性
    R-->>A: 校验通过
    A-->>U: 下发全新 AccessToken
    U->>G: 自动重试原业务请求
    G-->>U: 200 OK 返回用户数据`
  },
  {
    key: 'arch-flow',
    shortTitle: '系统架构图',
    title: '现代云原生微服务架构',
    category: 'Flowchart',
    desc: '带子图分层的横向架构拓扑图',
    code: `flowchart LR
    subgraph Client["客户端层"]
      Web["Vue 3 Web 端"]
      App["移动端 App"]
    end

    subgraph Gateway["接入与网关"]
      CDN["CDN / WAF"]
      GW["Nginx / API 网关"]
    end

    subgraph Services["核心微服务集群"]
      User["用户服务"]
      Order["订单服务"]
      Pay["支付服务"]
    end

    subgraph Data["存储与中间件"]
      PG[("PostgreSQL 主从")]
      Redis[("Redis 集群")]
      MQ[["Kafka 消息队列"]]
    end

    Web & App --> CDN --> GW
    GW --> User & Order & Pay
    User & Order --> PG
    User --> Redis
    Order --> MQ --> Pay`
  },
  {
    key: 'class',
    shortTitle: '类图',
    title: '电商订单领域类图',
    category: 'Class',
    desc: '面向对象实体属性、方法与聚合关系',
    code: `classDiagram
    class Order {
      +String orderId
      +Decimal totalAmount
      +OrderStatus status
      +pay() Boolean
      +cancel(reason) void
    }
    class OrderItem {
      +String skuId
      +String title
      +int quantity
      +Decimal unitPrice
    }
    class Payment {
      +String txId
      +String channel
      +Decimal paidAmount
      +refund() Boolean
    }
    class Customer {
      +String userId
      +String nickname
      +getVipDiscount() Decimal
    }

    Customer "1" --> "*" Order : 创建
    Order "1" *-- "1..*" OrderItem : 包含
    Order "1" --> "0..1" Payment : 关联`
  },
  {
    key: 'er',
    shortTitle: 'ER 实体图',
    title: 'SaaS 多租户数据库 ER 图',
    category: 'ER',
    desc: '数据库表结构、主键外键与关联基数',
    code: `erDiagram
    TENANT ||--o{ USER : has
    TENANT ||--o{ PROJECT : owns
    PROJECT ||--o{ TASK : contains
    USER ||--o{ TASK : assigned_to

    TENANT {
      bigint id PK
      string name
      string plan
      datetime created_at
    }
    USER {
      bigint id PK
      bigint tenant_id FK
      string email UK
      string role
    }
    PROJECT {
      bigint id PK
      bigint tenant_id FK
      string title
      string status
    }
    TASK {
      bigint id PK
      bigint project_id FK
      bigint assignee_id FK
      string priority
      date due_date
    }`
  },
  {
    key: 'state',
    shortTitle: '状态机图',
    title: '工单审批状态流转图',
    category: 'State',
    desc: '描述完整生命周期状态转换条件',
    code: `stateDiagram-v2
    [*] --> 草稿
    草稿 --> 待审核 : 提交申请
    待审核 --> 审核中 : 分配处理人
    审核中 --> 已通过 : 同意
    审核中 --> 已驳回 : 拒绝并填写原因
    已驳回 --> 草稿 : 修改重提
    已通过 --> 执行中 : 开始执行
    执行中 --> 已完成 : 验收通过
    已完成 --> [*]`
  },
  {
    key: 'mindmap',
    shortTitle: '思维导图',
    title: '前端性能优化知识树',
    category: 'Mindmap',
    desc: '简洁直观的层级发散思维导图',
    code: `mindmap
  root((前端性能优化))
    网络加载
      HTTP/2 与 Brotli
      CDN 静态资源加速
      按需分包懒加载
    渲染效率
      虚拟列表长滚动
      避免强制重排重绘
      防抖节流控制频率
    资源体积
      图片转 WebP/AVIF
      Tree Shaking
      字体子集化
    缓存策略
      强缓存与协商缓存
      Service Worker
      LocalStorage 持久化`
  },
  {
    key: 'gantt',
    shortTitle: '甘特图',
    title: '新产品 V2.0 发布排期',
    category: 'Gantt',
    desc: '项目里程碑、任务依赖与时间进度表',
    code: `gantt
    title 新产品 V2.0 发布排期表
    dateFormat  YYYY-MM-DD
    section 需求与设计
    需求评审与原型定稿 :done, d1, 2026-03-01, 5d
    UI 视觉稿输出      :active, d2, after d1, 6d
    section 研发实现
    后端接口开发       :r1, after d1, 10d
    前端工作台开发     :r2, after d2, 12d
    section 测试与上线
    集成联调与压测     :t1, after r2, 5d
    灰度发布与监控     :milestone, m1, after t1, 2d`
  },
  {
    key: 'pie',
    shortTitle: '饼图',
    title: '月度云服务器成本占比',
    category: 'Pie',
    desc: '快速呈现构成比例的数据饼图',
    code: `pie showData
    title 月度云服务器成本分布 (%)
    "计算实例 (EC2/ECS)" : 48
    "关系型数据库 (RDS)" : 26
    "对象存储与 CDN" : 14
    "负载均衡与弹性 IP" : 7
    "日志监控与备份" : 5`
  },
  {
    key: 'git',
    shortTitle: 'Git 分支图',
    title: '团队 GitFlow 发布协作流',
    category: 'Git',
    desc: '可视化主干、开发分支、特性与热修复提交记录',
    code: `gitGraph
    commit id: "init"
    branch develop
    checkout develop
    commit id: "feat-layout"
    branch feature/export
    checkout feature/export
    commit id: "svg-export"
    commit id: "png-retina"
    checkout develop
    merge feature/export
    checkout main
    merge develop tag: "v1.0.0"
    branch hotfix/safari
    commit id: "fix-canvas"
    checkout main
    merge hotfix/safari tag: "v1.0.1"`
  }
]

const DIAGRAM_LABELS = {
  flowchart: 'Flowchart 流程图',
  graph: 'Graph 流程图',
  sequencediagram: 'Sequence 时序图',
  classdiagram: 'Class 类图',
  statediagram: 'State 状态图',
  erdiagram: 'ER 关系图',
  gantt: 'Gantt 甘特图',
  mindmap: 'Mindmap 思维导图',
  pie: 'Pie 饼图',
  gitgraph: 'Git 分支图',
  journey: 'Journey 旅程图',
  quadrantchart: 'Quadrant 象限图',
  timeline: 'Timeline 时间轴',
  xychart: 'XY 图表',
  sankey: 'Sankey 桑基图',
  block: 'Block 块图',
  architecture: 'Architecture 架构图',
  c4context: 'C4 架构图',
  kanban: 'Kanban 看板'
}

/* ---------------- 响应式状态 ---------------- */
const code = ref(SAMPLES[0].code)
const currentSampleKey = ref(SAMPLES[0].key)
const activeTab = ref('code')
const uiDark = ref(false)
const sidebarCollapsed = ref(false)
const sidebarWidth = ref(420)
const isFocusMode = ref(false)
const autoRender = ref(true)
const editorWrap = ref(true)
const quickSamplesOpen = ref(true)

const config = reactive({
  themeKey: 'classic',
  bgKey: 'dots',
  look: 'classic',
  curve: 'basis',
  fontSize: 14,
  nodeSpacing: 45,
  rankSpacing: 52,
  exportPadding: 28,
  htmlLabels: true,
  exportWithBg: true,
  exportScale: 2,
  fontFamily: ''
})

const rawJsonText = ref('{}')
const rawJsonError = ref('')

const isRendering = ref(false)
const isExporting = ref(false)
const renderError = ref('')
const renderErrorLine = ref(null)
const renderMs = ref(null)
const hasRenderedSvg = ref(false)
const svgSize = reactive({ width: 0, height: 0 })
const svgViewBox = reactive({ x: 0, y: 0, w: 0, h: 0 })

const view = reactive({ scale: 1, x: 0, y: 0 })
const isPanning = ref(false)

const exportModalOpen = ref(false)
const exportOpts = reactive({
  format: 'png',
  scale: 2,
  quality: 0.92,
  withBg: true,
  padding: 28,
  filename: 'mermaid-diagram'
})

const historyList = ref([])

const workspaceRef = ref(null)
const canvasWrapRef = ref(null)
const svgStageRef = ref(null)
const fileInputRef = ref(null)
let cmView = null
let renderSeq = 0
let lastRenderKey = ''
let debounceTimer = null
let resizeObserver = null
let firstFitDone = false

/* ---------------- 计算属性 ---------------- */
const currentTheme = computed(() => THEMES.find((t) => t.key === config.themeKey) || THEMES[0])
const currentBg = computed(() => BACKGROUNDS.find((b) => b.key === config.bgKey) || BACKGROUNDS[0])

const cmExtensions = computed(() => {
  const exts = [markdown()]
  if (editorWrap.value) exts.push(EditorView.lineWrapping)
  if (uiDark.value) exts.push(oneDark)
  return exts
})

const detectedDiagramLabel = computed(() => {
  const lines = code.value.split('\n')
  let inFrontmatter = false
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim()
    if (!trimmed) continue
    if (i === 0 && trimmed === '---') {
      inFrontmatter = true
      continue
    }
    if (inFrontmatter) {
      if (trimmed === '---') inFrontmatter = false
      continue
    }
    if (trimmed.startsWith('%%')) continue
    const firstWord = trimmed.split(/[\s({]/)[0].toLowerCase().replace(/-v2$|-beta$/, '')
    return DIAGRAM_LABELS[firstWord] || trimmed.split(/\s/)[0] || 'Diagram'
  }
  return '空画布'
})

const canvasCustomBgStyle = computed(() => {
  const bg = currentBg.value
  if (bg.type === 'dots') {
    return {
      backgroundColor: bg.solid,
      backgroundImage: `radial-gradient(${bg.dotColor} 1.25px, transparent 1.25px)`,
      backgroundSize: '20px 20px'
    }
  }
  if (bg.type === 'grid') {
    return {
      backgroundColor: bg.solid,
      backgroundImage: `linear-gradient(${bg.lineColor} 1px, transparent 1px), linear-gradient(90deg, ${bg.lineColor} 1px, transparent 1px)`,
      backgroundSize: '24px 24px'
    }
  }
  if (bg.type === 'blueprint') {
    return {
      backgroundColor: bg.solid,
      backgroundImage: `linear-gradient(${bg.lineColor} 1px, transparent 1px), linear-gradient(90deg, ${bg.lineColor} 1px, transparent 1px)`,
      backgroundSize: '24px 24px'
    }
  }
  if (bg.type === 'gradient') {
    return {
      background: `linear-gradient(135deg, ${bg.gradStart} 0%, ${bg.gradMid} 50%, ${bg.gradEnd} 100%)`
    }
  }
  if (bg.type === 'checker') {
    return {
      backgroundColor: '#fff',
      backgroundImage:
        'linear-gradient(45deg, #eceef2 25%, transparent 25%), linear-gradient(-45deg, #eceef2 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #eceef2 75%), linear-gradient(-45deg, transparent 75%, #eceef2 75%)',
      backgroundSize: '18px 18px',
      backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0'
    }
  }
  return { backgroundColor: bg.solid }
})

const stageTransformStyle = computed(() => ({
  transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`
}))

const estimatedExportDim = computed(() => {
  const rawW = (svgViewBox.w || svgSize.width || 600) + exportOpts.padding * 2
  const rawH = (svgViewBox.h || svgSize.height || 400) + exportOpts.padding * 2
  const scale = exportOpts.format === 'svg' ? 1 : exportOpts.scale
  let w = Math.round(rawW * scale)
  let h = Math.round(rawH * scale)
  let clamped = false
  if (exportOpts.format !== 'svg') {
    const maxEdge = 12000
    const maxPixels = 48_000_000
    const ratio = Math.min(1, maxEdge / Math.max(w, 1), maxEdge / Math.max(h, 1), Math.sqrt(maxPixels / Math.max(w * h, 1)))
    if (ratio < 1) {
      w = Math.round(w * ratio)
      h = Math.round(h * ratio)
      clamped = true
    }
  }
  return { w: Math.max(1, w), h: Math.max(1, h), clamped }
})

/* ---------------- 工具函数 ---------------- */
function getBgThumbStyle(bg) {
  if (bg.type === 'dots') {
    return { backgroundColor: bg.solid, backgroundImage: `radial-gradient(${bg.dotColor} 1px, transparent 1px)`, backgroundSize: '6px 6px' }
  }
  if (bg.type === 'grid' || bg.type === 'blueprint') {
    return { backgroundColor: bg.solid, backgroundImage: `linear-gradient(${bg.lineColor} 1px, transparent 1px), linear-gradient(90deg, ${bg.lineColor} 1px, transparent 1px)`, backgroundSize: '7px 7px' }
  }
  if (bg.type === 'gradient') {
    return { background: `linear-gradient(135deg, ${bg.gradStart}, ${bg.gradMid}, ${bg.gradEnd})` }
  }
  if (bg.type === 'checker') {
    return { backgroundImage: 'linear-gradient(45deg, #d1d5db 25%, transparent 25%), linear-gradient(-45deg, #d1d5db 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d1d5db 75%), linear-gradient(-45deg, transparent 75%, #d1d5db 75%)', backgroundSize: '8px 8px', backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0' }
  }
  return { backgroundColor: bg.solid }
}

function deepMerge(target, source) {
  if (!source || typeof source !== 'object' || Array.isArray(source)) return target
  const out = { ...target }
  for (const key of Object.keys(source)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      out[key] = deepMerge(out[key] || {}, source[key])
    } else {
      out[key] = source[key]
    }
  }
  return out
}

function encodeUtf8Base64Url(str) {
  const bytes = new TextEncoder().encode(str)
  let binary = ''
  bytes.forEach((b) => (binary += String.fromCharCode(b)))
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function decodeUtf8Base64Url(b64url) {
  let b64 = b64url.replace(/-/g, '+').replace(/_/g, '/')
  while (b64.length % 4) b64 += '='
  const binary = atob(b64)
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

function parseRawJsonOverride() {
  const txt = (rawJsonText.value || '').trim()
  if (!txt || txt === '{}') {
    rawJsonError.value = ''
    return {}
  }
  try {
    const parsed = JSON.parse(txt)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      rawJsonError.value = '必须是 JSON 对象'
      return {}
    }
    rawJsonError.value = ''
    return parsed
  } catch (e) {
    rawJsonError.value = 'JSON 格式无效：' + e.message
    return {}
  }
}

/* ---------------- 核心渲染引擎 ---------------- */
function buildMermaidConfig() {
  const font = (config.fontFamily || '').trim() || DEFAULT_FONT_STACK
  const theme = currentTheme.value
  const override = parseRawJsonOverride()

  const baseConfig = {
    startOnLoad: false,
    suppressErrorRendering: true,
    securityLevel: 'strict',
    theme: 'base',
    look: config.look,
    fontFamily: font,
    htmlLabels: config.htmlLabels,
    themeVariables: {
      ...theme.vars,
      fontFamily: font,
      fontSize: `${config.fontSize}px`
    },
    flowchart: {
      htmlLabels: config.htmlLabels,
      curve: config.curve,
      nodeSpacing: config.nodeSpacing,
      rankSpacing: config.rankSpacing,
      padding: 14,
      wrappingWidth: 260,
      useMaxWidth: false
    },
    sequence: {
      useMaxWidth: false,
      boxMargin: 10,
      noteMargin: 10,
      messageMargin: 35
    },
    class: { useMaxWidth: false, htmlLabels: config.htmlLabels },
    state: { useMaxWidth: false },
    er: { useMaxWidth: false },
    gantt: { useMaxWidth: false },
    mindmap: { useMaxWidth: false },
    pie: { useMaxWidth: false },
    gitGraph: { useMaxWidth: false }
  }

  const merged = deepMerge(baseConfig, override)
  // 安全兜底：禁止用户误将 securityLevel 改为 loose 导致脚本风险
  merged.securityLevel = 'strict'
  merged.startOnLoad = false
  merged.suppressErrorRendering = true
  return merged
}

function measureSvgBounds(svgEl) {
  let vb = { x: 0, y: 0, w: 0, h: 0 }
  const vbAttr = svgEl.getAttribute('viewBox')
  if (vbAttr) {
    const nums = vbAttr.trim().split(/[\s,]+/).map(Number)
    if (nums.length === 4 && nums.every((n) => Number.isFinite(n))) {
      vb = { x: nums[0], y: nums[1], w: nums[2], h: nums[3] }
    }
  }
  try {
    const box = svgEl.getBBox()
    if (Number.isFinite(box.width) && Number.isFinite(box.height) && box.width > 0 && box.height > 0) {
      if (vb.w > 0 && vb.h > 0) {
        const minX = Math.min(vb.x, box.x)
        const minY = Math.min(vb.y, box.y)
        const maxX = Math.max(vb.x + vb.w, box.x + box.width)
        const maxY = Math.max(vb.y + vb.h, box.y + box.height)
        return { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
      }
      return { x: box.x, y: box.y, w: box.width, h: box.height }
    }
  } catch {
    // 忽略隐藏元素时的 getBBox 异常
  }
  if (vb.w > 0 && vb.h > 0) return vb
  const rect = svgEl.getBoundingClientRect()
  return { x: 0, y: 0, w: Math.max(rect.width, 300), h: Math.max(rect.height, 200) }
}

async function renderDiagram(force = false) {
  const source = code.value.trim()
  if (!source) {
    renderError.value = ''
    renderErrorLine.value = null
    if (svgStageRef.value) svgStageRef.value.innerHTML = ''
    hasRenderedSvg.value = false
    svgSize.width = 0
    svgSize.height = 0
    lastRenderKey = ''
    return
  }

  const mConfig = buildMermaidConfig()
  const renderKey = `${source}__${JSON.stringify(mConfig)}`
  if (!force && renderKey === lastRenderKey) return

  const mySeq = ++renderSeq
  const renderId = `ms-svg-${Date.now().toString(36)}-${mySeq}`
  isRendering.value = true
  const t0 = performance.now()

  try {
    mermaid.initialize(mConfig)
    // 使用双参数调用，同时兼容 Mermaid v10 / v11 / v12 / v13
    const result = await mermaid.render(renderId, source)
    if (mySeq !== renderSeq) return // 已有更新的渲染任务，丢弃过期结果

    const stage = svgStageRef.value
    if (!stage) return
    stage.innerHTML = result.svg

    if (typeof result.bindFunctions === 'function') {
      try {
        result.bindFunctions(stage)
      } catch {
        // 个别图表类型无需绑定事件
      }
    }

    await nextTick()
    const svgEl = stage.querySelector('svg')
    if (svgEl) {
      svgEl.style.maxWidth = 'none'
      svgEl.style.height = 'auto'
      const bounds = measureSvgBounds(svgEl)
      svgViewBox.x = bounds.x
      svgViewBox.y = bounds.y
      svgViewBox.w = bounds.w
      svgViewBox.h = bounds.h
      svgSize.width = bounds.w
      svgSize.height = bounds.h
      svgEl.setAttribute('width', String(bounds.w))
      svgEl.setAttribute('height', String(bounds.h))
      svgEl.setAttribute('viewBox', `${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}`)
    }

    hasRenderedSvg.value = true
    renderError.value = ''
    renderErrorLine.value = null
    lastRenderKey = renderKey
    renderMs.value = Math.round(performance.now() - t0)

    if (!firstFitDone) {
      firstFitDone = true
      fitToView()
    }
    persistState()
  } catch (err) {
    if (mySeq !== renderSeq) return
    const msg = (err?.message || String(err)).trim()
    renderError.value = msg
    const lineMatch = msg.match(/line\s+(\d+)/i)
    renderErrorLine.value = lineMatch ? Number(lineMatch[1]) : null
  } finally {
    // 清理 Mermaid 可能残留的临时节点
    const temp = document.getElementById('d' + renderId)
    if (temp) temp.remove()
    if (mySeq === renderSeq) {
      isRendering.value = false
    }
  }
}

function scheduleRender(delay = 280) {
  if (!autoRender.value) return
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => renderDiagram(false), delay)
}

/* ---------------- 核心导出引擎（高一致性 / 防裁切） ---------------- */
function buildSvgBackgroundNodes(svgDoc, bg, x, y, w, h, uid) {
  const ns = 'http://www.w3.org/2000/svg'
  const defs = svgDoc.createElementNS(ns, 'defs')
  const rect = svgDoc.createElementNS(ns, 'rect')
  rect.setAttribute('x', String(x))
  rect.setAttribute('y', String(y))
  rect.setAttribute('width', String(w))
  rect.setAttribute('height', String(h))

  if (bg.type === 'dots') {
    const pattern = svgDoc.createElementNS(ns, 'pattern')
    pattern.setAttribute('id', `bg-pat-${uid}`)
    pattern.setAttribute('width', '20')
    pattern.setAttribute('height', '20')
    pattern.setAttribute('patternUnits', 'userSpaceOnUse')
    const base = svgDoc.createElementNS(ns, 'rect')
    base.setAttribute('width', '20')
    base.setAttribute('height', '20')
    base.setAttribute('fill', bg.solid)
    const dot = svgDoc.createElementNS(ns, 'circle')
    dot.setAttribute('cx', '10')
    dot.setAttribute('cy', '10')
    dot.setAttribute('r', '1.2')
    dot.setAttribute('fill', bg.dotColor)
    pattern.appendChild(base)
    pattern.appendChild(dot)
    defs.appendChild(pattern)
    rect.setAttribute('fill', `url(#bg-pat-${uid})`)
  } else if (bg.type === 'grid' || bg.type === 'blueprint') {
    const pattern = svgDoc.createElementNS(ns, 'pattern')
    pattern.setAttribute('id', `bg-pat-${uid}`)
    pattern.setAttribute('width', '24')
    pattern.setAttribute('height', '24')
    pattern.setAttribute('patternUnits', 'userSpaceOnUse')
    const base = svgDoc.createElementNS(ns, 'rect')
    base.setAttribute('width', '24')
    base.setAttribute('height', '24')
    base.setAttribute('fill', bg.solid)
    const path = svgDoc.createElementNS(ns, 'path')
    path.setAttribute('d', 'M 24 0 L 0 0 0 24')
    path.setAttribute('fill', 'none')
    path.setAttribute('stroke', bg.lineColor)
    path.setAttribute('stroke-width', '1')
    pattern.appendChild(base)
    pattern.appendChild(path)
    defs.appendChild(pattern)
    rect.setAttribute('fill', `url(#bg-pat-${uid})`)
  } else if (bg.type === 'gradient') {
    const grad = svgDoc.createElementNS(ns, 'linearGradient')
    grad.setAttribute('id', `bg-grad-${uid}`)
    grad.setAttribute('x1', '0%')
    grad.setAttribute('y1', '0%')
    grad.setAttribute('x2', '100%')
    grad.setAttribute('y2', '100%')
    ;[
      ['0%', bg.gradStart],
      ['50%', bg.gradMid],
      ['100%', bg.gradEnd]
    ].forEach(([offset, color]) => {
      const stop = svgDoc.createElementNS(ns, 'stop')
      stop.setAttribute('offset', offset)
      stop.setAttribute('stop-color', color)
      grad.appendChild(stop)
    })
    defs.appendChild(grad)
    rect.setAttribute('fill', `url(#bg-grad-${uid})`)
  } else {
    rect.setAttribute('fill', bg.solid || (currentTheme.value.dark ? '#0f172a' : '#ffffff'))
  }

  return { defs: defs.childNodes.length ? defs : null, rect }
}

function buildStandaloneSvg({ padding = 28, withBg = true, forceOpaque = false } = {}) {
  const liveSvg = svgStageRef.value?.querySelector('svg')
  if (!liveSvg) throw new Error('当前画布没有可导出的图表')

  const bounds = measureSvgBounds(liveSvg)
  const vbX = bounds.x - padding
  const vbY = bounds.y - padding
  const vbW = bounds.w + padding * 2
  const vbH = bounds.h + padding * 2

  const clone = liveSvg.cloneNode(true)
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink')
  clone.setAttribute('viewBox', `${vbX} ${vbY} ${vbW} ${vbH}`)
  clone.setAttribute('width', String(Math.ceil(vbW)))
  clone.setAttribute('height', String(Math.ceil(vbH)))
  clone.style.maxWidth = 'none'
  clone.style.overflow = 'visible'
  clone.style.backgroundColor = 'transparent'

  // 确保 foreignObject 内部直接子节点具备 XHTML 命名空间，防止独立 SVG XML 解析失效
  clone.querySelectorAll('foreignObject').forEach((fo) => {
    Array.from(fo.children).forEach((child) => {
      if (!child.getAttribute('xmlns')) {
        child.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml')
      }
    })
  })

  // 内联跨平台字体与基础重置样式，确保导出图与页面预览一致
  const fontStack = (config.fontFamily || '').trim() || DEFAULT_FONT_STACK
  const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style')
  styleEl.textContent = `
    * { box-sizing: border-box; }
    text, tspan, foreignObject div, foreignObject span, foreignObject p {
      font-family: ${fontStack};
    }
    foreignObject p { margin: 0; padding: 0; }
  `
  clone.insertBefore(styleEl, clone.firstChild)

  // 按需烘焙背景场景（JPG 强制使用实底）
  const shouldDrawBg = forceOpaque || (withBg && currentBg.value.type !== 'checker')
  if (shouldDrawBg) {
    const bgConf =
      withBg && currentBg.value.type !== 'checker'
        ? currentBg.value
        : { type: 'solid', solid: currentTheme.value.dark ? '#0f172a' : '#ffffff' }
    const uid = Date.now().toString(36)
    const { defs, rect } = buildSvgBackgroundNodes(document, bgConf, vbX, vbY, vbW, vbH, uid)
    clone.insertBefore(rect, clone.firstChild)
    if (defs) clone.insertBefore(defs, clone.firstChild)
  }

  let serialized = new XMLSerializer().serializeToString(clone)
  // 保障 XML 声明头部干净合法
  if (!serialized.startsWith('<?xml')) {
    serialized = `<?xml version="1.0" encoding="UTF-8"?>\n${serialized}`
  }
  return { svgString: serialized, width: vbW, height: vbH }
}

function svgToRasterBlob({ format = 'png', scale = 2, quality = 0.92, padding = 28, withBg = true }) {
  const isJpg = format === 'jpg'
  const { svgString, width, height } = buildStandaloneSvg({
    padding,
    withBg,
    forceOpaque: isJpg
  })

  // 安全限幅：防止超高倍率图超出浏览器 Canvas 内存上限变成空白
  const maxEdge = 12000
  const maxPixels = 48_000_000
  let outW = Math.round(width * scale)
  let outH = Math.round(height * scale)
  const ratio = Math.min(1, maxEdge / Math.max(outW, 1), maxEdge / Math.max(outH, 1), Math.sqrt(maxPixels / Math.max(outW * outH, 1)))
  if (ratio < 1) {
    outW = Math.round(outW * ratio)
    outH = Math.round(outH * ratio)
  }

  const mime = isJpg ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png'
  const dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString)

  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = outW
        canvas.height = outH
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('无法创建 Canvas 2D 上下文'))
          return
        }
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        if (isJpg) {
          ctx.fillStyle = currentTheme.value.dark ? '#0f172a' : '#ffffff'
          ctx.fillRect(0, 0, outW, outH)
        }
        ctx.drawImage(img, 0, 0, outW, outH)
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('导出空白：当前浏览器可能拦截了富文本 SVG，请切换至「纯 SVG 兼容模式」重试'))
              return
            }
            resolve(blob)
          },
          mime,
          format === 'png' ? undefined : quality
        )
      } catch (e) {
        if (e?.name === 'SecurityError') {
          reject(new Error('SECURITY_TAINTED'))
        } else {
          reject(e)
        }
      }
    }
    img.onerror = () => {
      reject(new Error('SVG 解析为位图失败，建议切换「纯 SVG 兼容模式」后重新导出'))
    }
    img.src = dataUrl
  })
}

async function exportImage({ format, scale = config.exportScale, quality = 0.92, withBg = config.exportWithBg, padding = config.exportPadding, filename = 'mermaid-diagram' }) {
  if (!hasRenderedSvg.value) {
    message.warning('当前没有可导出的图表')
    return
  }
  isExporting.value = true
  try {
    const safeName = (filename || 'mermaid-diagram').replace(/[\\/:*?"<>|]/g, '_')
    if (format === 'svg') {
      const { svgString } = buildStandaloneSvg({ padding, withBg, forceOpaque: false })
      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' })
      saveAs(blob, `${safeName}.svg`)
      message.success('已导出 SVG 矢量图')
      return
    }
    const blob = await svgToRasterBlob({ format, scale, quality, padding, withBg })
    saveAs(blob, `${safeName}.${format}`)
    message.success(`已导出 ${format.toUpperCase()}（${scale}x）`)
  } catch (err) {
    if (err.message === 'SECURITY_TAINTED') {
      Modal.confirm({
        title: '检测到浏览器安全限制',
        content: '当前浏览器限制导出包含富文本 HTML 标签（foreignObject）的位图。是否一键切换为「纯 SVG 高兼容模式」并重新渲染？',
        okText: '一键切换兼容模式',
        cancelText: '取消',
        onOk: async () => {
          config.htmlLabels = false
          await nextTick()
          await renderDiagram(true)
          message.success('已切换至纯 SVG 兼容模式，请再次点击导出')
        }
      })
    } else {
      message.error(err.message || '导出失败')
    }
  } finally {
    isExporting.value = false
  }
}

async function copyPngToClipboard() {
  if (!hasRenderedSvg.value) {
    message.warning('当前没有可复制的图表')
    return
  }
  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
    message.warning('当前浏览器环境不支持直接复制图片（请使用 HTTPS 或直接导出 PNG）')
    return
  }
  const hide = message.loading('正在生成高清图片...', 0)
  try {
    const blob = await svgToRasterBlob({
      format: 'png',
      scale: config.exportScale,
      withBg: config.exportWithBg,
      padding: config.exportPadding
    })
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
    message.success('已复制高清 PNG 到剪贴板，可直接粘贴')
  } catch (err) {
    message.error(err.message === 'SECURITY_TAINTED' ? '请先切换为「纯 SVG 兼容模式」后再复制' : err.message || '复制失败')
  } finally {
    hide()
  }
}

function printAsPdf() {
  if (!hasRenderedSvg.value) return
  try {
    const { svgString } = buildStandaloneSvg({ padding: config.exportPadding, withBg: config.exportWithBg, forceOpaque: false })
    const win = window.open('', '_blank', 'width=1024,height=768')
    if (!win) {
      message.warning('弹出窗口被浏览器拦截，请允许弹窗后重试')
      return
    }
    win.document.open()
    win.document.write(`<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>打印 Mermaid 图表</title><style>
      @page { margin: 12mm; size: auto; }
      body { margin: 0; display: flex; align-items: center; justify-content: center; min-height: 100vh; }
      svg { max-width: 100%; max-height: 95vh; height: auto; }
    </style></head><body>${svgString}<script>window.onload=function(){setTimeout(function(){window.print()},200)}<\/script></body></html>`)
    win.document.close()
  } catch (e) {
    message.error('打印失败：' + e.message)
  }
}

function handleQuickExport({ key }) {
  if (key === 'png-2x') exportImage({ format: 'png', scale: 2 })
  else if (key === 'png-3x') exportImage({ format: 'png', scale: 3 })
  else if (key === 'svg') exportImage({ format: 'svg' })
  else if (key === 'webp-2x') exportImage({ format: 'webp', scale: 2 })
  else if (key === 'jpg-2x') exportImage({ format: 'jpg', scale: 2, withBg: true })
  else if (key === 'copy-png') copyPngToClipboard()
  else if (key === 'copy-svg') {
    try {
      const { svgString } = buildStandaloneSvg({ padding: config.exportPadding, withBg: config.exportWithBg })
      copyText(svgString, '已复制独立 SVG 源码')
    } catch (e) {
      message.error(e.message)
    }
  } else if (key === 'mmd') {
    saveAs(new Blob([code.value], { type: 'text/plain;charset=utf-8' }), 'mermaid-diagram.mmd')
    message.success('已下载 .mmd 源码')
  } else if (key === 'print') {
    printAsPdf()
  } else if (key === 'modal') {
    openExportModal()
  }
}

function openExportModal() {
  exportOpts.scale = config.exportScale
  exportOpts.withBg = config.exportWithBg
  exportOpts.padding = config.exportPadding
  exportModalOpen.value = true
}

async function executeModalExport() {
  await exportImage({ ...exportOpts })
  exportModalOpen.value = false
}

async function switchToCompatibleSvgMode() {
  config.htmlLabels = false
  await nextTick()
  await renderDiagram(true)
  message.success('已切换至纯 SVG 兼容模式')
}

/* ---------------- 画布缩放与平移 ---------------- */
function fitToView() {
  const wrap = canvasWrapRef.value
  if (!wrap || svgSize.width <= 0 || svgSize.height <= 0) return
  const pad = 76
  const availW = Math.max(120, wrap.clientWidth - pad * 2)
  const availH = Math.max(120, wrap.clientHeight - pad * 2 - 40)
  const scale = Math.min(availW / svgSize.width, availH / svgSize.height, 1.8)
  view.scale = Math.max(0.15, Number(scale.toFixed(3)))
  view.x = (wrap.clientWidth - svgSize.width * view.scale) / 2
  view.y = (wrap.clientHeight - svgSize.height * view.scale) / 2 - 14
}

function resetZoom() {
  const wrap = canvasWrapRef.value
  if (!wrap) return
  view.scale = 1
  view.x = (wrap.clientWidth - svgSize.width) / 2
  view.y = (wrap.clientHeight - svgSize.height) / 2 - 14
}

function zoomBy(factor) {
  const wrap = canvasWrapRef.value
  if (!wrap) return
  const cx = wrap.clientWidth / 2
  const cy = wrap.clientHeight / 2
  applyZoomAt(factor, cx, cy)
}

function applyZoomAt(factor, clientX, clientY) {
  const nextScale = Math.min(5, Math.max(0.12, view.scale * factor))
  const ratio = nextScale / view.scale
  view.x = clientX - (clientX - view.x) * ratio
  view.y = clientY - (clientY - view.y) * ratio
  view.scale = nextScale
}

function onCanvasWheel(e) {
  const wrap = canvasWrapRef.value
  if (!wrap) return
  const rect = wrap.getBoundingClientRect()
  const factor = e.deltaY < 0 ? 1.1 : 0.91
  applyZoomAt(factor, e.clientX - rect.left, e.clientY - rect.top)
}

function onCanvasMouseDown(e) {
  if (e.button !== 0) return
  isPanning.value = true
  const startX = e.clientX
  const startY = e.clientY
  const origX = view.x
  const origY = view.y
  const onMove = (ev) => {
    view.x = origX + (ev.clientX - startX)
    view.y = origY + (ev.clientY - startY)
  }
  const onUp = () => {
    isPanning.value = false
    window.removeEventListener('mousemove', onMove)
    window.removeEventListener('mouseup', onUp)
  }
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
}

/* ---------------- 分栏拖拽 ---------------- */
function startResize(e) {
  const startX = e.clientX
  const origW = sidebarWidth.value
  const onMove = (ev) => {
    const maxW = Math.min(720, (workspaceRef.value?.clientWidth || 1200) - 340)
    sidebarWidth.value = Math.max(280, Math.min(maxW, origW + (ev.clientX - startX)))
  }
  const onUp = () => {
    window.removeEventListener('mousemove', onMove)
    window.removeEventListener('mouseup', onUp)
  }
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
}

/* ---------------- 编辑辅助、模板、历史、分享 ---------------- */
function handleEditorReady(payload) {
  cmView = payload.view
}

function onEditorKeydown(e) {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault()
    renderDiagram(true)
  }
}

function insertSnippet(snippet) {
  if (cmView) {
    const sel = cmView.state.selection.main
    cmView.dispatch({
      changes: { from: sel.from, to: sel.to, insert: snippet },
      selection: { anchor: sel.from + snippet.length }
    })
    cmView.focus()
  } else {
    code.value += snippet
  }
}

function formatCode() {
  const cleaned = code.value
    .split('\n')
    .map((line) => line.replace(/\s+$/, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  code.value = cleaned
  message.success('已清理多余空行')
}

function switchDirection(dir) {
  const reg = /^(\s*(?:flowchart|graph)\s+)(TD|TB|BT|RL|LR)\b/m
  if (reg.test(code.value)) {
    code.value = code.value.replace(reg, `$1${dir}`)
    message.success(`已切换布局方向为 ${dir}`)
  } else {
    message.info('当前图表类型不是 Flowchart/Graph，不支持直接切换方向')
  }
}

function toggleHandDrawn() {
  config.look = config.look === 'handDrawn' ? 'classic' : 'handDrawn'
}

function applySample(sample) {
  saveSnapshot(false)
  currentSampleKey.value = sample.key
  code.value = sample.code
  firstFitDone = false
  nextTick(() => renderDiagram(true))
  message.success(`已加载：${sample.title}`)
}

async function copyText(text, okMsg = '已复制') {
  try {
    await navigator.clipboard.writeText(text)
    message.success(okMsg)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    ta.remove()
    message.success(okMsg)
  }
}

function copyShareLink() {
  try {
    const payload = JSON.stringify({ code: code.value, config: { ...config } })
    const hash = 'ms=' + encodeUtf8Base64Url(payload)
    const url = `${location.origin}${location.pathname}${location.search}#${hash}`
    window.history.replaceState(null, '', '#' + hash)
    copyText(url, '已生成并复制可分享链接')
  } catch {
    message.error('生成分享链接失败')
  }
}

function triggerImport() {
  fileInputRef.value?.click()
}

function onFileImported(e) {
  const file = e.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    const content = String(reader.result || '').trim()
    // 自动提取 Markdown 中的 ```mermaid 代码块
    const fence = content.match(/```mermaid\s*([\s\S]*?)```/i)
    code.value = fence ? fence[1].trim() : content
    firstFitDone = false
    message.success(`已导入 ${file.name}`)
    e.target.value = ''
  }
  reader.readAsText(file, 'utf-8')
}

function saveSnapshot(notify = false) {
  const trimmed = code.value.trim()
  if (!trimmed) return
  if (historyList.value[0]?.code === trimmed) {
    if (notify) message.info('当前内容与最近一条快照相同')
    return
  }
  const now = new Date()
  historyList.value.unshift({
    id: Date.now().toString(36),
    type: detectedDiagramLabel.value.split(' ')[0],
    timeLabel: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`,
    preview: trimmed.split('\n').slice(0, 2).join(' / ').slice(0, 72),
    code: trimmed
  })
  historyList.value = historyList.value.slice(0, 20)
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(historyList.value))
  } catch {
    // 忽略存储满
  }
  if (notify) message.success('已保存快照')
}

function restoreSnapshot(item) {
  code.value = item.code
  firstFitDone = false
  message.success('已恢复历史快照')
}

function deleteSnapshot(id) {
  historyList.value = historyList.value.filter((x) => x.id !== id)
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(historyList.value))
  } catch {
    // ignore
  }
}

/* ---------------- 持久化与初始化 ---------------- */
function persistState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        code: code.value,
        config: { ...config },
        uiDark: uiDark.value
      })
    )
  } catch {
    // ignore
  }
}

function loadInitialState() {
  // 1. 优先从 URL Hash 分享链接恢复
  const hash = location.hash || ''
  const match = hash.match(/#ms=([A-Za-z0-9\-_]+)/)
  if (match) {
    try {
      const parsed = JSON.parse(decodeUtf8Base64Url(match[1]))
      if (typeof parsed.code === 'string') code.value = parsed.code
      if (parsed.config && typeof parsed.config === 'object') Object.assign(config, parsed.config)
      return
    } catch {
      // 忽略损坏的分享链接
    }
  }
  // 2. 其次从 localStorage 恢复
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      if (typeof parsed.code === 'string' && parsed.code.trim()) code.value = parsed.code
      if (parsed.config) Object.assign(config, parsed.config)
      if (typeof parsed.uiDark === 'boolean') uiDark.value = parsed.uiDark
    }
    const hist = localStorage.getItem(HISTORY_KEY)
    if (hist) historyList.value = JSON.parse(hist)
  } catch {
    // ignore
  }
}

/* ---------------- 监听与生命周期 ---------------- */
watch(code, () => scheduleRender(260))
watch(
  () => ({ ...config, rawJson: rawJsonText.value }),
  () => scheduleRender(120),
  { deep: true }
)

// 切换至暗夜主题时贴心建议蓝图背景，切回浅色时自动还原点阵（不强制覆盖其他自定义背景）
watch(
  () => config.themeKey,
  (nextKey, prevKey) => {
    if (nextKey === 'cyber' && config.bgKey === 'dots') config.bgKey = 'blueprint'
    if (prevKey === 'cyber' && config.bgKey === 'blueprint') config.bgKey = 'dots'
  }
)

onMounted(async () => {
  loadInitialState()
  await nextTick()
  await renderDiagram(true)

  if (canvasWrapRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      if (hasRenderedSvg.value && !firstFitDone) fitToView()
    })
    resizeObserver.observe(canvasWrapRef.value)
  }
})

onBeforeUnmount(() => {
  if (debounceTimer) clearTimeout(debounceTimer)
  resizeObserver?.disconnect()
})
</script>

<style lang="scss" scoped>
.ms-root {
  --ms-bg: #f6f8fc;
  --ms-surface: #ffffff;
  --ms-surface-soft: #f8fafc;
  --ms-border: #e5e9f2;
  --ms-text: #0f172a;
  --ms-text-muted: #64748b;
  --ms-accent: #e11d48;
  --ms-accent-soft: #fff1f2;
  --ms-primary: #4f46e5;
  --ms-shadow: 0 6px 24px rgba(15, 23, 42, 0.08);

  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100vh;
  overflow: hidden;
  background: var(--ms-bg);
  color: var(--ms-text);
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif;

  &.ms-dark {
    --ms-bg: #0b1120;
    --ms-surface: #111827;
    --ms-surface-soft: #1e293b;
    --ms-border: #263246;
    --ms-text: #f1f5f9;
    --ms-text-muted: #94a3b8;
    --ms-accent-soft: rgba(225, 29, 72, 0.16);
    --ms-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
  }

  &.ms-focus {
    position: fixed;
    inset: 0;
    z-index: 999;
  }
}

/* ---------- 顶部栏 ---------- */
.ms-header {
  height: 54px;
  padding: 0 14px;
  background: var(--ms-surface);
  border-bottom: 1px solid var(--ms-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
}

.ms-header-left,
.ms-header-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ms-icon-btn {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: 1px solid var(--ms-border);
  background: var(--ms-surface-soft);
  color: var(--ms-text);
  cursor: pointer;
  display: grid;
  place-items: center;
  &:hover { border-color: var(--ms-primary); color: var(--ms-primary); }
}

.ms-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-right: 4px;
}

.ms-logo {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  display: grid;
  place-items: center;
  color: #fff;
  background: linear-gradient(135deg, #f43f5e, #6366f1);
  box-shadow: 0 4px 12px rgba(244, 63, 94, 0.3);
}

.ms-brand-text {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.02em;
  background: linear-gradient(90deg, #e11d48, #4f46e5);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.ms-type-tag {
  margin: 0;
  background: var(--ms-surface-soft);
  color: var(--ms-text-muted);
  font-size: 12px;
  border-radius: 6px;
}

.ms-perf-badge {
  font-size: 12px;
  color: #059669;
  background: rgba(16, 185, 129, 0.1);
  padding: 2px 8px;
  border-radius: 999px;
  font-variant-numeric: tabular-nums;
}

.ms-auto-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
  padding-right: 4px;
}

.ms-muted-label {
  font-size: 12px;
  color: var(--ms-text-muted);
}

.ms-export-btn {
  background: linear-gradient(135deg, #e11d48, #4f46e5) !important;
  border: none !important;
}

/* ---------- 主体 ---------- */
.ms-main {
  flex: 1;
  display: flex;
  min-height: 0;
  overflow: hidden;
  padding: 10px;
  gap: 0;
}

.ms-sidebar {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background: var(--ms-surface);
  border: 1px solid var(--ms-border);
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
}

.ms-tabs {
  display: flex;
  border-bottom: 1px solid var(--ms-border);
  padding: 6px 8px 0;
  gap: 4px;
  background: var(--ms-surface-soft);
  flex-shrink: 0;
}

.ms-tab {
  border: none;
  background: transparent;
  padding: 8px 12px;
  font-size: 13px;
  font-weight: 500;
  color: var(--ms-text-muted);
  cursor: pointer;
  border-bottom: 2px solid transparent;
  display: flex;
  align-items: center;
  gap: 5px;
  transition: all 0.15s;

  &:hover { color: var(--ms-text); }
  &.active {
    color: var(--ms-primary);
    border-bottom-color: var(--ms-primary);
    font-weight: 600;
  }
}

.ms-tab-pane {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.ms-scroll-pane {
  overflow-y: auto;
  padding: 14px;
}

/* 代码编辑区 */
.ms-editor-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 10px;
  border-bottom: 1px solid var(--ms-border);
  gap: 6px;
  flex-wrap: wrap;
}

.ms-snippet-group,
.ms-tool-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.ms-chip-btn,
.ms-mini-btn {
  border: 1px solid var(--ms-border);
  background: var(--ms-surface-soft);
  color: var(--ms-text-muted);
  border-radius: 6px;
  padding: 2px 7px;
  font-size: 11.5px;
  cursor: pointer;
  transition: all 0.15s;

  &:hover,
  &.active {
    border-color: var(--ms-primary);
    color: var(--ms-primary);
    background: rgba(79, 70, 229, 0.08);
  }
}

.ms-editor-box {
  flex: 1;
  min-height: 0;
  overflow: hidden;

  :deep(.cm-editor) {
    height: 100%;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'PingFang SC', monospace;
  }
  :deep(.cm-scroller) {
    overflow: auto;
  }
}

.ms-error-panel {
  border-top: 1px solid #fecaca;
  background: #fef2f2;
  color: #991b1b;
  padding: 8px 12px;
  max-height: 120px;
  overflow: auto;
  flex-shrink: 0;
}
.ms-dark .ms-error-panel {
  background: rgba(153, 27, 27, 0.2);
  border-top-color: rgba(248, 113, 113, 0.35);
  color: #fca5a5;
}
.ms-error-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 4px;
}
.ms-error-msg {
  margin: 0;
  font-size: 11.5px;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: ui-monospace, monospace;
}

.ms-quick-samples {
  border-top: 1px solid var(--ms-border);
  background: var(--ms-surface-soft);
  padding: 8px 10px;
  flex-shrink: 0;
}
.ms-qs-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  color: var(--ms-text);
}
.ms-qs-arrow {
  font-size: 11.5px;
  font-weight: 400;
  color: var(--ms-text-muted);
}
.ms-qs-grid {
  margin-top: 8px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ms-qs-btn {
  border: 1px solid var(--ms-border);
  background: var(--ms-surface);
  color: var(--ms-text);
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 7px;
  cursor: pointer;
  transition: all 0.15s;
  &:hover { border-color: var(--ms-primary); color: var(--ms-primary); }
  &.active {
    background: var(--ms-primary);
    border-color: var(--ms-primary);
    color: #fff;
  }
}

/* 配置页 */
.ms-cfg-section {
  margin-bottom: 18px;
  padding-bottom: 14px;
  border-bottom: 1px dashed var(--ms-border);
  &:last-child { border-bottom: none; margin-bottom: 0; }
}
.ms-cfg-title {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 6px;
}
.ms-theme-grid,
.ms-bg-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.ms-theme-card,
.ms-bg-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 9px;
  border: 1px solid var(--ms-border);
  background: var(--ms-surface-soft);
  color: var(--ms-text);
  cursor: pointer;
  font-size: 12.5px;
  transition: all 0.15s;

  &:hover { border-color: var(--ms-primary); }
  &.active {
    border-color: var(--ms-primary);
    box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.18);
    font-weight: 600;
  }
}
.ms-theme-swatches {
  display: flex;
  gap: 2px;
  i { width: 11px; height: 11px; border-radius: 3px; display: block; }
}
.ms-bg-preview {
  width: 22px;
  height: 16px;
  border-radius: 4px;
  border: 1px solid rgba(100, 116, 139, 0.25);
  flex-shrink: 0;
}
.ms-cfg-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12.5px;
  margin-bottom: 10px;
  gap: 8px;
}
.ms-dir-btns {
  display: flex;
  gap: 4px;
}
.ms-cfg-slider {
  margin-bottom: 8px;
  .ms-slider-head {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    color: var(--ms-text-muted);
  }
}
.ms-compat-box {
  background: var(--ms-surface-soft);
  padding: 12px;
  border-radius: 10px;
  border: 1px solid var(--ms-border);
}
.ms-hint {
  font-size: 11.5px;
  line-height: 1.55;
  color: var(--ms-text-muted);
  margin: 0;
}
.ms-inline-error {
  font-size: 11.5px;
  color: #dc2626;
  margin-top: 4px;
}

/* 模板与历史 */
.ms-sample-list,
.ms-history-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ms-sample-card {
  border: 1px solid var(--ms-border);
  background: var(--ms-surface-soft);
  border-radius: 10px;
  padding: 10px 12px;
  cursor: pointer;
  transition: all 0.15s;
  &:hover { border-color: var(--ms-primary); transform: translateY(-1px); }
  &.active { border-color: var(--ms-primary); background: rgba(79, 70, 229, 0.06); }
}
.ms-sample-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}
.ms-sample-title {
  font-size: 13px;
  font-weight: 600;
}
.ms-sample-desc {
  margin: 0;
  font-size: 12px;
  color: var(--ms-text-muted);
}

.ms-history-actions { margin-bottom: 12px; }
.ms-history-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border: 1px solid var(--ms-border);
  background: var(--ms-surface-soft);
  border-radius: 10px;
  padding: 8px 10px;
}
.ms-history-info { flex: 1; min-width: 0; cursor: pointer; }
.ms-history-name { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--ms-text-muted); margin-bottom: 4px; }
.ms-history-preview {
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: ui-monospace, monospace;
}
.ms-del-btn {
  border: none;
  background: transparent;
  color: var(--ms-text-muted);
  cursor: pointer;
  padding: 4px;
  border-radius: 6px;
  &:hover { color: #e11d48; background: rgba(225, 29, 72, 0.1); }
}

/* ---------- 拖拽分割条 ---------- */
.ms-resizer {
  width: 10px;
  cursor: col-resize;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  .ms-resizer-bar {
    width: 3px;
    height: 44px;
    border-radius: 99px;
    background: var(--ms-border);
    transition: all 0.15s;
  }
  &:hover .ms-resizer-bar {
    background: var(--ms-primary);
    height: 72px;
  }
}

/* ---------- 右侧画布 ---------- */
.ms-canvas-wrap {
  flex: 1;
  position: relative;
  border: 1px solid var(--ms-border);
  border-radius: 14px;
  overflow: hidden;
  cursor: grab;
  user-select: none;
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);

  &.dragging { cursor: grabbing; }
}

.ms-canvas-stage {
  position: absolute;
  top: 0;
  left: 0;
  transform-origin: 0 0;
  will-change: transform;
}

.ms-svg-mount {
  display: inline-block;
  line-height: 0;
  :deep(svg) {
    display: block;
    overflow: visible;
  }
}

.ms-canvas-empty {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  pointer-events: none;
}

/* HUD 浮标 */
.ms-canvas-hud-left {
  position: absolute;
  top: 12px;
  left: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  z-index: 10;
}

.ms-canvas-hud-right {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 10;
}

.ms-hud-pill {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 5px 11px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(226, 232, 240, 0.9);
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.07);
  font-size: 12px;
  color: #334155;
}
.ms-dark .ms-hud-pill {
  background: rgba(17, 24, 39, 0.88);
  border-color: rgba(51, 65, 85, 0.85);
  color: #e2e8f0;
}

.ms-hud-compat {
  color: #047857;
  font-weight: 500;
}
.ms-hud-dim {
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
  border-left: 1px solid rgba(148, 163, 184, 0.35);
  padding-left: 7px;
}
.ms-hud-err-text {
  color: #dc2626;
  cursor: pointer;
  text-decoration: underline;
}
.ms-status-dot {
  width: 7px;
  height: 7px;
  border-radius: 99px;
  &.ok { background: #10b981; }
  &.loading { background: #f59e0b; animation: ms-pulse 0.8s infinite alternate; }
  &.err { background: #ef4444; }
}
@keyframes ms-pulse { from { opacity: 0.4; } to { opacity: 1; } }

.ms-zoom-group { padding: 3px 6px; gap: 2px; }
.ms-hud-btn {
  width: 26px;
  height: 26px;
  border: none;
  background: transparent;
  color: inherit;
  border-radius: 6px;
  cursor: pointer;
  display: grid;
  place-items: center;
  &:hover { background: rgba(79, 70, 229, 0.12); color: #4f46e5; }
}
.ms-zoom-val {
  min-width: 46px;
  height: 26px;
  border: none;
  background: transparent;
  color: inherit;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  border-radius: 6px;
  &:hover { background: rgba(148, 163, 184, 0.18); }
}
.ms-hud-divider {
  width: 1px;
  height: 16px;
  background: rgba(148, 163, 184, 0.35);
  margin: 0 3px;
}

/* 底部悬浮控制条 */
.ms-floating-bar {
  position: absolute;
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 12;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(226, 232, 240, 0.95);
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.12);
  max-width: calc(100% - 24px);
  white-space: nowrap;
}
.ms-dark .ms-floating-bar {
  background: rgba(17, 24, 39, 0.92);
  border-color: rgba(51, 65, 85, 0.9);
}

.ms-fb-themes {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 0 4px;
}
.ms-fb-dot {
  width: 16px;
  height: 16px;
  border-radius: 99px;
  border: 2px solid transparent;
  cursor: pointer;
  transition: transform 0.15s;
  &:hover { transform: scale(1.18); }
  &.active {
    border-color: #fff;
    box-shadow: 0 0 0 2px #4f46e5;
    transform: scale(1.1);
  }
}

.ms-fb-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: none;
  background: transparent;
  color: #334155;
  font-size: 12.5px;
  font-weight: 500;
  padding: 5px 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s;

  &:hover { background: rgba(79, 70, 229, 0.08); color: #4f46e5; }
  &.active { background: rgba(79, 70, 229, 0.12); color: #4f46e5; }
  &.primary {
    background: linear-gradient(135deg, #e11d48, #4f46e5);
    color: #fff;
    padding: 5px 12px;
    &:hover { opacity: 0.92; color: #fff; }
  }
}
.ms-dark .ms-fb-btn:not(.primary) { color: #e2e8f0; }

.ms-canvas-tip {
  position: absolute;
  bottom: 18px;
  right: 14px;
  font-size: 11px;
  color: #94a3b8;
  pointer-events: none;
}

.ms-pop-bgs {
  display: grid;
  grid-template-columns: repeat(2, 120px);
  gap: 6px;
}
.ms-pop-bg-btn {
  display: flex;
  align-items: center;
  gap: 7px;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #334155;
  border-radius: 7px;
  padding: 5px 8px;
  font-size: 12px;
  cursor: pointer;
  &:hover,
  &.active { border-color: #4f46e5; color: #4f46e5; }
}
.ms-pop-bg-swatch {
  width: 18px;
  height: 14px;
  border-radius: 3px;
  border: 1px solid rgba(0, 0, 0, 0.15);
}

/* 导出弹窗 */
.ms-export-modal {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 6px;
}
.ms-em-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.ms-em-label {
  font-size: 13px;
  font-weight: 500;
  color: #334155;
}
.ms-em-sub {
  font-size: 12px;
  color: #64748b;
}
.ms-em-summary {
  padding: 10px 12px;
  border-radius: 9px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  font-size: 12.5px;
  color: #334155;
}
.ms-em-compat-note {
  margin-top: 6px;
  font-size: 12px;
  color: #64748b;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  line-height: 1.5;
  a { color: #4f46e5; cursor: pointer; }
}
</style>