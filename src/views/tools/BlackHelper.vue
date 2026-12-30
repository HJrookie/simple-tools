<template>
  <div class="cmd-tool-page">
    <!-- 顶部标题栏 -->
    <div class="page-header">
      <div class="header-left">
        <div class="title-row">
          <CodeOutlined class="title-icon" />
          <h2>Shell 命令格式修复工具</h2>
          <a-tag color="blue">TUI / AI 折行修复</a-tag>
        </div>
        <p class="subtitle">
          一键修复从终端、Claude Code / Codex、tmux、网页、文档中复制时产生的硬折行、填充空格、不可见字符与引号错乱
        </p>
      </div>
      <a-space wrap>
        <a-button @click="loadExample">
          <template #icon><ExperimentOutlined /></template>
          载入测试样例
        </a-button>
        <a-button type="primary" ghost @click="pasteFromClipboard">
          <template #icon><SnippetsOutlined /></template>
          粘贴并修复
        </a-button>
        <a-button danger ghost :disabled="!rawInput" @click="clearAll">
          <template #icon><DeleteOutlined /></template>
          清空
        </a-button>
      </a-space>
    </div>

    <!-- 控制面板 -->
    <a-card class="control-card" size="small" :bordered="false">
      <div class="control-bar">
        <div class="control-group">
          <span class="control-label">输出模式：</span>
          <a-radio-group v-model:value="options.outputMode" button-style="solid" size="small">
            <a-radio-button value="single">单行可执行</a-radio-button>
            <a-radio-button value="multiline">智能多行修复</a-radio-button>
            <a-radio-button value="pretty">易读多行 (&& / |)</a-radio-button>
          </a-radio-group>
        </div>

        <div class="control-group">
          <span class="control-label">折行拼接：</span>
          <a-radio-group v-model:value="options.wrapMode" size="small">
            <a-tooltip title="适用于 Claude Code / Codex / ChatGPT / PDF 等按词折行场景（行尾和行首间补单空格）">
              <a-radio-button value="word">按词折行（推荐）</a-radio-button>
            </a-tooltip>
            <a-tooltip title="适用于 raw xterm / tmux / PuTTY 达到列宽直接截断单词的场景">
              <a-radio-button value="char">终端硬截断</a-radio-button>
            </a-tooltip>
          </a-radio-group>
        </div>

        <div class="control-group toggles">
          <a-popover trigger="click" placement="bottomRight">
            <template #content>
              <div class="advanced-options">
                <div class="opt-item">
                  <span>压缩引号外多余空格</span>
                  <a-switch v-model:checked="options.collapseSpacesOutsideQuotes" size="small" />
                </div>
                <div class="opt-item">
                  <span>剥离 Markdown 围栏 (```)</span>
                  <a-switch v-model:checked="options.stripCodeFences" size="small" />
                </div>
                <div class="opt-item">
                  <span>剥离 TUI 边框线 (│ ┌ ─)</span>
                  <a-switch v-model:checked="options.stripBoxBorders" size="small" />
                </div>
                <div class="opt-item">
                  <span>移除行首提示符 ($ / # / ❯)</span>
                  <a-switch v-model:checked="options.stripPrompt" size="small" />
                </div>
                <div class="opt-item">
                  <span>修复弯引号 (“ ” ‘ ’)</span>
                  <a-switch v-model:checked="options.fixSmartQuotes" size="small" />
                </div>
                <div class="opt-item">
                  <span>修复参数长破折号 (—flag → --flag)</span>
                  <a-switch v-model:checked="options.fixSmartDashes" size="small" />
                </div>
                <div class="opt-item">
                  <span>粘贴后自动复制结果</span>
                  <a-switch v-model:checked="options.autoCopyOnPaste" size="small" />
                </div>
              </div>
            </template>
            <a-button size="small">
              <template #icon><SettingOutlined /></template>
              高级清洗规则
            </a-button>
          </a-popover>
        </div>
      </div>
    </a-card>

    <!-- 输入输出主区域 -->
    <a-row :gutter="[16, 16]" class="editor-grid">
      <!-- 左侧：原始输入 -->
      <a-col :xs="24" :lg="12">
        <a-card class="panel-card" size="small" :bordered="false">
          <template #title>
            <span class="panel-title">原始粘贴内容</span>
          </template>
          <template #extra>
            <a-space size="small">
              <a-tag v-if="result.meta.detectedWrapWidth" color="purple">
                检测到 {{ result.meta.detectedWrapWidth }} 列固定折行
              </a-tag>
              <span class="stat-text">
                {{ result.meta.rawLines }} 行 · {{ rawInput.length }} 字符
              </span>
            </a-space>
          </template>

          <a-textarea
            v-model:value="rawInput"
            class="code-textarea"
            placeholder="直接 Ctrl+V / Cmd+V 粘贴从终端、AI 工具或文档复制的杂乱命令..."
            :auto-size="{ minRows: 12, maxRows: 20 }"
            spellcheck="false"
            @paste="handleInputPaste"
          />

          <!-- 清洗诊断标签 -->
          <div v-if="rawInput && diagnosticTags.length" class="diag-bar">
            <span class="diag-label">已自动处理：</span>
            <a-space wrap size="small">
              <a-tag v-for="tag in diagnosticTags" :key="tag.text" :color="tag.color">
                {{ tag.text }}
              </a-tag>
            </a-space>
          </div>
        </a-card>
      </a-col>

      <!-- 右侧：修复结果 -->
      <a-col :xs="24" :lg="12">
        <a-card class="panel-card" size="small" :bordered="false">
          <template #title>
            <a-space>
              <span class="panel-title">修复后的可执行命令</span>
              <a-tag v-if="result.output && result.validation.valid" color="success">
                <template #icon><CheckCircleOutlined /></template>
                语法校验通过
              </a-tag>
              <a-tag v-else-if="result.output && !result.validation.valid" color="error">
                <template #icon><CloseCircleOutlined /></template>
                存在未闭合语法
              </a-tag>
            </a-space>
          </template>
          <template #extra>
            <a-space size="small">
              <span v-if="result.output" class="stat-text">
                {{ result.output.split('\n').length }} 行 · {{ result.output.length }} 字符
              </span>
              <a-button
                type="primary"
                size="small"
                :disabled="!result.output"
                @click="copyOutput"
              >
                <template #icon>
                  <CheckOutlined v-if="copied" />
                  <CopyOutlined v-else />
                </template>
                {{ copied ? '已复制' : '复制命令' }}
              </a-button>
            </a-space>
          </template>

          <div class="output-terminal" :class="{ 'is-empty': !result.output }">
            <pre v-if="result.output" class="output-pre">{{ result.output }}</pre>
            <div v-else class="empty-hint">
              等待粘贴原始命令，修复结果将实时显示在这里
            </div>
          </div>

          <!-- 语法校验与安全提示 -->
          <div v-if="result.output" class="validation-area">
            <a-alert
              v-for="(err, idx) in result.validation.errors"
              :key="'e-' + idx"
              type="error"
              show-icon
              :message="err"
              class="val-alert"
            />
            <a-alert
              v-for="(warn, idx) in result.validation.warnings"
              :key="'w-' + idx"
              type="warning"
              show-icon
              :message="warn"
              class="val-alert"
            />
            <a-alert
              v-if="result.validation.valid && result.validation.warnings.length === 0"
              type="success"
              show-icon
              :message="result.validation.summary"
              class="val-alert"
            />
          </div>
        </a-card>
      </a-col>
    </a-row>

    <!-- 底部增强检查面板：拼接点微调 + 命令阶段拆解 -->
    <a-collapse
      v-if="result.output && (result.joinPoints.length > 0 || result.stages.length > 1)"
      v-model:activeKey="activeCollapseKeys"
      class="extra-collapse"
      :bordered="false"
    >
      <!-- 1. 折行拼接点检查与单点微调 -->
      <a-collapse-panel
        v-if="result.joinPoints.length > 0"
        key="joins"
      >
        <template #header>
          <a-space>
            <SwapOutlined />
            <span>折行拼接点检查与微调（共 {{ result.joinPoints.length }} 处，点击徽章可单点切换）</span>
            <a-button
              v-if="Object.keys(joinOverrides).length > 0"
              type="link"
              size="small"
              @click.stop="resetOverrides"
            >
              重置微调
            </a-button>
          </a-space>
        </template>

        <div class="join-list">
          <div v-for="jp in result.joinPoints" :key="jp.index" class="join-item">
            <span class="join-idx">#{{ jp.index + 1 }}</span>
            <code class="join-ctx left" :title="jp.leftFull">{{ jp.leftPreview }}</code>
            <a-tooltip title="点击切换：空格拼接 / 无缝拼接 / 保留换行">
              <a-tag
                class="join-badge"
                :color="joinBadgeMeta[jp.effectiveType].color"
                @click="cycleJoinOverride(jp.index, jp.effectiveType)"
              >
                {{ joinBadgeMeta[jp.effectiveType].label }}
                <span v-if="jp.isOverridden">*</span>
              </a-tag>
            </a-tooltip>
            <code class="join-ctx right" :title="jp.rightFull">{{ jp.rightPreview }}</code>
            <span class="join-reason">{{ jp.reason }}</span>
          </div>
        </div>
      </a-collapse-panel>

      <!-- 2. 命令管道/阶段拆解预览 -->
      <a-collapse-panel
        v-if="result.stages.length > 1"
        key="stages"
      >
        <template #header>
          <a-space>
            <EyeOutlined />
            <span>命令执行步骤拆解（共 {{ result.stages.length }} 步，执行前快速核对）</span>
          </a-space>
        </template>

        <div class="stage-list">
          <div v-for="(stage, idx) in result.stages" :key="idx" class="stage-item">
            <div class="stage-header">
              <a-tag color="geekblue">步骤 {{ idx + 1 }}</a-tag>
              <a-tag v-if="stage.connector" color="default">前置连接符：{{ stage.connector }}</a-tag>
              <a-button
                type="link"
                size="small"
                @click="copyText(stage.command, `已复制步骤 ${idx + 1}`)"
              >
                仅复制此步
              </a-button>
            </div>
            <pre class="stage-code">{{ stage.command }}</pre>
          </div>
        </div>
      </a-collapse-panel>
    </a-collapse>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import {
  CodeOutlined,
  CopyOutlined,
  CheckOutlined,
  DeleteOutlined,
  SettingOutlined,
  ExperimentOutlined,
  SnippetsOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  SwapOutlined,
  EyeOutlined
} from '@ant-design/icons-vue'

const STORAGE_KEY = 'simple-tools:cmd-formatter:options:v1'

const rawInput = ref('')
const copied = ref(false)
const activeCollapseKeys = ref(['stages'])
const joinOverrides = reactive({})

const options = reactive({
  outputMode: 'single', // 'single' | 'multiline' | 'pretty'
  wrapMode: 'word', // 'word' | 'char'
  collapseSpacesOutsideQuotes: true,
  stripCodeFences: true,
  stripBoxBorders: true,
  stripPrompt: true,
  fixSmartQuotes: true,
  fixSmartDashes: true,
  autoCopyOnPaste: false
})

const joinBadgeMeta = {
  space: { label: '␣ 空格拼接', color: 'blue' },
  none: { label: '⌧ 无缝拼接', color: 'orange' },
  newline: { label: '↵ 保留换行', color: 'green' }
}

// 持久化配置
onMounted(() => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      Object.assign(options, JSON.parse(saved))
    }
  } catch {
    // 忽略本地存储异常
  }
})

watch(
  options,
  (val) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(val))
    } catch {
      // 忽略本地存储异常
    }
  },
  { deep: true }
)

// 输入变化时重置手动单点覆盖
watch(rawInput, () => {
  resetOverrides()
})

function resetOverrides() {
  Object.keys(joinOverrides).forEach((k) => delete joinOverrides[k])
}

function cycleJoinOverride(index, currentType) {
  const order = ['space', 'none', 'newline']
  const nextType = order[(order.indexOf(currentType) + 1) % order.length]
  joinOverrides[index] = nextType
}

// ==================== 核心 Shell 词法状态机 ====================

function createLexerState() {
  return {
    stack: ['normal'], // 'normal' | 'single' | 'double' | 'backtick' | 'subshell'
    parenDepth: [0],
    braceDepth: [0],
    bracketDepth: [0],
    escaped: false
  }
}

function advanceLexerChar(state, ch, nextCh) {
  const top = state.stack[state.stack.length - 1]

  if (state.escaped) {
    state.escaped = false
    return { consumedNext: false, context: top }
  }

  if (top === 'single') {
    if (ch === "'") {
      state.stack.pop()
    }
    return { consumedNext: false, context: 'single' }
  }

  if (top === 'double') {
    if (ch === '\\') {
      state.escaped = true
      return { consumedNext: false, context: 'double' }
    }
    if (ch === '"') {
      state.stack.pop()
      return { consumedNext: false, context: 'double' }
    }
    if (ch === '$' && nextCh === '(') {
      state.stack.push('subshell')
      state.parenDepth.push(0)
      state.braceDepth.push(0)
      state.bracketDepth.push(0)
      return { consumedNext: true, context: 'subshell' }
    }
    if (ch === '`') {
      state.stack.push('backtick')
      return { consumedNext: false, context: 'backtick' }
    }
    return { consumedNext: false, context: 'double' }
  }

  if (top === 'backtick') {
    if (ch === '\\') {
      state.escaped = true
      return { consumedNext: false, context: 'backtick' }
    }
    if (ch === '`') {
      state.stack.pop()
    }
    return { consumedNext: false, context: 'backtick' }
  }

  // 'normal' or 'subshell'
  if (ch === '\\') {
    state.escaped = true
    return { consumedNext: false, context: top }
  }
  if (ch === "'") {
    state.stack.push('single')
    return { consumedNext: false, context: 'single' }
  }
  if (ch === '"') {
    state.stack.push('double')
    return { consumedNext: false, context: 'double' }
  }
  if (ch === '`') {
    state.stack.push('backtick')
    return { consumedNext: false, context: 'backtick' }
  }
  if (ch === '$' && nextCh === '(') {
    state.stack.push('subshell')
    state.parenDepth.push(0)
    state.braceDepth.push(0)
    state.bracketDepth.push(0)
    return { consumedNext: true, context: 'subshell' }
  }

  const depthIdx = state.parenDepth.length - 1
  if (ch === '(') {
    state.parenDepth[depthIdx]++
  } else if (ch === ')') {
    if (state.parenDepth[depthIdx] > 0) {
      state.parenDepth[depthIdx]--
    } else if (top === 'subshell') {
      state.stack.pop()
      state.parenDepth.pop()
      state.braceDepth.pop()
      state.bracketDepth.pop()
    }
  } else if (ch === '{') {
    state.braceDepth[depthIdx]++
  } else if (ch === '}') {
    if (state.braceDepth[depthIdx] > 0) state.braceDepth[depthIdx]--
  } else if (ch === '[') {
    state.bracketDepth[depthIdx]++
  } else if (ch === ']') {
    if (state.bracketDepth[depthIdx] > 0) state.bracketDepth[depthIdx]--
  }

  return { consumedNext: false, context: top }
}

function scanStringWithLexer(str, state = createLexerState()) {
  for (let i = 0; i < str.length; i++) {
    const res = advanceLexerChar(state, str[i], str[i + 1])
    if (res.consumedNext) i++
  }
  return state
}

function isLexerOpen(state) {
  if (state.stack.length > 1) return true
  if (state.escaped) return true
  if (state.parenDepth.some((d) => d > 0)) return true
  if (state.braceDepth.some((d) => d > 0)) return true
  if (state.bracketDepth.some((d) => d > 0)) return true
  return false
}

// 判断行尾是否有奇数个反斜杠（即有效的续行转义符）
function endsWithUnescapedBackslash(str) {
  let count = 0
  for (let i = str.length - 1; i >= 0 && str[i] === '\\'; i--) {
    count++
  }
  return count % 2 === 1
}

// 仅压缩顶层引号外多余空格（严格保留单/双引号内部空格）
function collapseSpacesOutsideQuotes(str) {
  const state = createLexerState()
  let out = ''
  let prevWasSpace = false

  for (let i = 0; i < str.length; i++) {
    const ch = str[i]
    const nextCh = str[i + 1]
    const topBefore = state.stack[state.stack.length - 1]
    const wasEscaped = state.escaped

    if (
      (topBefore === 'normal' || topBefore === 'subshell') &&
      !wasEscaped &&
      (ch === ' ' || ch === '\t')
    ) {
      if (!prevWasSpace) {
        out += ' '
        prevWasSpace = true
      }
      continue
    }

    prevWasSpace = false
    const res = advanceLexerChar(state, ch, nextCh)
    out += ch
    if (res.consumedNext) {
      out += nextCh
      i++
    }
  }
  return out.trim()
}

// 按顶层连接符 (&& / || / ; / |) 拆解命令阶段
function splitTopLevelStages(cmd) {
  const state = createLexerState()
  const stages = []
  let current = ''
  let pendingConnector = ''

  for (let i = 0; i < cmd.length; i++) {
    const ch = cmd[i]
    const nextCh = cmd[i + 1]
    const isTopNormal =
      state.stack.length === 1 &&
      state.stack[0] === 'normal' &&
      !state.escaped &&
      state.parenDepth[0] === 0 &&
      state.braceDepth[0] === 0

    if (isTopNormal) {
      if (ch === '&' && nextCh === '&') {
        if (current.trim()) {
          stages.push({ connector: pendingConnector, command: current.trim() })
        }
        pendingConnector = '&&'
        current = ''
        i++
        continue
      }
      if (ch === '|' && nextCh === '|') {
        if (current.trim()) {
          stages.push({ connector: pendingConnector, command: current.trim() })
        }
        pendingConnector = '||'
        current = ''
        i++
        continue
      }
      if (ch === '|') {
        if (current.trim()) {
          stages.push({ connector: pendingConnector, command: current.trim() })
        }
        pendingConnector = '|'
        current = ''
        continue
      }
      if (ch === ';') {
        if (current.trim()) {
          stages.push({ connector: pendingConnector, command: current.trim() })
        }
        pendingConnector = ';'
        current = ''
        continue
      }
    }

    const res = advanceLexerChar(state, ch, nextCh)
    current += ch
    if (res.consumedNext) {
      current += nextCh
      i++
    }
  }

  if (current.trim()) {
    stages.push({ connector: pendingConnector, command: current.trim() })
  }

  return stages
}

// 易读多行格式化（顶层 && / || / | 换行并加 \ 续行符）
function formatPrettyMultiLine(cmd) {
  const stages = splitTopLevelStages(cmd)
  if (stages.length <= 1) return cmd

  return stages
    .map((stage, idx) => {
      const next = stages[idx + 1]
      if (!next) return stage.command
      if (next.connector === ';') {
        return `${stage.command};`
      }
      return `${stage.command} ${next.connector} \\`
    })
    .join('\n')
}

// 提取 ssh / bash -c / sh -c 中的单引号远程命令做二次语法检查
function extractNestedSingleQuotedCommands(cmd) {
  const results = []
  const pattern = /(?:^|[\s;&|])(?:ssh\b[^'\n]*?|bash\s+-c|sh\s+-c)\s+'([^']+)'/g
  let match
  while ((match = pattern.exec(cmd)) !== null) {
    if (match[1] && match[1].length > 5) {
      results.push(match[1])
    }
  }
  return results
}

// 语法与健壮性校验
function validateShellCommand(cmd, outputMode) {
  const errors = []
  const warnings = []

  if (!cmd) {
    return { valid: true, errors, warnings, summary: '' }
  }

  const state = scanStringWithLexer(cmd)
  const top = state.stack[state.stack.length - 1]

  if (top === 'single') {
    errors.push("存在未闭合的单引号 (')，请检查原始命令是否复制不完整。")
  } else if (top === 'double') {
    errors.push('存在未闭合的双引号 (")，请检查原始命令或转义符 \\"。')
  } else if (top === 'backtick') {
    errors.push('存在未闭合的反引号 (`)。')
  } else if (top === 'subshell') {
    errors.push('存在未闭合的子 Shell 替换 $(...)。')
  }

  if (state.parenDepth.some((d) => d > 0)) {
    errors.push('存在未闭合的圆括号 ()。')
  }
  if (state.escaped) {
    errors.push('命令末尾存在孤立的反斜杠转义符 (\\)。')
  }

  // 二次校验嵌套的 ssh / bash -c 内部命令
  const nestedCmds = extractNestedSingleQuotedCommands(cmd)
  nestedCmds.forEach((inner, idx) => {
    const innerState = scanStringWithLexer(inner)
    if (isLexerOpen(innerState)) {
      const innerTop = innerState.stack[innerState.stack.length - 1]
      errors.push(
        `嵌套远程/子命令 #${idx + 1} 内部存在未闭合语法（状态：${innerTop}），请核对内部引号或括号。`
      )
    }
  })

  // 检测残余不可见控制字符或非标准空格
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u00a0\u200b-\u200f\ufeff]/.test(cmd)) {
    warnings.push('结果中仍检测到不可见控制字符，请谨慎检查。')
  }

  // 单行模式下检测顶层 # 注释风险
  if (outputMode === 'single') {
    const commentCheckState = createLexerState()
    for (let i = 0; i < cmd.length; i++) {
      const ch = cmd[i]
      const prev = i > 0 ? cmd[i - 1] : ' '
      const topState = commentCheckState.stack[commentCheckState.stack.length - 1]
      if (
        topState === 'normal' &&
        !commentCheckState.escaped &&
        ch === '#' &&
        /\s/.test(prev)
      ) {
        warnings.push('检测到顶层 # 注释符，单行合并可能会导致后续内容被注释掉；如含注释请切换为「智能多行修复」。')
        break
      }
      const res = advanceLexerChar(commentCheckState, ch, cmd[i + 1])
      if (res.consumedNext) i++
    }
  }

  // 高危命令温和提醒
  if (/(?:^|[\s;&|])rm\s+-[a-zA-Z]*r[a-zA-Z]*f|(?:^|[\s;&|])rm\s+-[a-zA-Z]*f[a-zA-Z]*r/.test(cmd)) {
    warnings.push('命令中包含 rm -rf 高危操作，执行前请仔细核对路径与目标主机。')
  }

  const valid = errors.length === 0
  const nestedNote = nestedCmds.length > 0 ? `（含 ${nestedCmds.length} 处嵌套远程/子命令深度校验）` : ''
  const summary = valid
    ? `引号、括号与子 Shell 全部闭合${nestedNote}，可直接粘贴到终端执行。`
    : ''

  return { valid, errors, warnings, summary }
}

// ==================== 核心清洗与折行重组引擎 ====================

function processCommand(input, opts, overrides) {
  const stats = {
    ansiRemoved: 0,
    crRemoved: 0,
    invisibleRemoved: 0,
    unicodeSpacesFixed: 0,
    smartQuotesFixed: 0,
    smartDashesFixed: 0,
    fencesRemoved: false,
    bordersRemoved: false,
    promptRemoved: false,
    continuationsFixed: 0,
    emptyLinesTrimmed: 0
  }

  if (!input || !input.trim()) {
    return {
      output: '',
      meta: { rawLines: 0, detectedWrapWidth: 0, commonIndent: 0, stats },
      joinPoints: [],
      stages: [],
      validation: { valid: true, errors: [], warnings: [], summary: '' }
    }
  }

  let text = input

  // 1. 剥离 ANSI 终端转义序列
  const ansiRegex = /\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~]|\][^\x07\x1B]*(?:\x07|\x1B\\))/g
  text = text.replace(ansiRegex, () => {
    stats.ansiRemoved++
    return ''
  })

  // 2. 统一换行符 CRLF / CR -> LF
  text = text.replace(/\r\n|\r/g, () => {
    stats.crRemoved++
    return '\n'
  })

  // 3. 清理零宽字符与 BOM
  text = text.replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, () => {
    stats.invisibleRemoved++
    return ''
  })

  // 4. 替换非标准 Unicode 空格（NBSP / 全角空格等）
  text = text.replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g, () => {
    stats.unicodeSpacesFixed++
    return ' '
  })

  // 5. 修复中文/文档弯引号
  if (opts.fixSmartQuotes) {
    text = text.replace(/[“”]/g, () => {
      stats.smartQuotesFixed++
      return '"'
    })
    text = text.replace(/[‘’]/g, () => {
      stats.smartQuotesFixed++
      return "'"
    })
  }

  // 6. 修复参数长破折号（仅针对 CLI 选项场景，不破坏普通文本）
  if (opts.fixSmartDashes) {
    text = text.replace(/(^|\s)—([a-zA-Z0-9])/g, (_, pre, ch) => {
      stats.smartDashesFixed++
      return `${pre}--${ch}`
    })
    text = text.replace(/(^|\s)–([a-zA-Z0-9])/g, (_, pre, ch) => {
      stats.smartDashesFixed++
      return `${pre}-${ch}`
    })
  }

  let rawLines = text.split('\n')
  const totalRawLines = rawLines.length

  // 7. 去除首尾纯空白行
  while (rawLines.length > 0 && rawLines[0].trim() === '') {
    rawLines.shift()
    stats.emptyLinesTrimmed++
  }
  while (rawLines.length > 0 && rawLines[rawLines.length - 1].trim() === '') {
    rawLines.pop()
    stats.emptyLinesTrimmed++
  }

  // 8. 剥离 Markdown 代码围栏
  if (opts.stripCodeFences && rawLines.length >= 2) {
    const firstIsFence = /^\s*```[a-zA-Z0-9_-]*\s*$/.test(rawLines[0])
    const lastIsFence = /^\s*```\s*$/.test(rawLines[rawLines.length - 1])
    if (firstIsFence && lastIsFence) {
      rawLines = rawLines.slice(1, -1)
      stats.fencesRemoved = true
    } else if (firstIsFence) {
      rawLines = rawLines.slice(1)
      stats.fencesRemoved = true
    }
  }

  // 9. 剥离 TUI 边框线（例如 Claude Code / tmux / Rich / Box 框）
  if (opts.stripBoxBorders && rawLines.length > 0) {
    // 过滤纯水平边框行
    const beforeLen = rawLines.length
    rawLines = rawLines.filter((l) => !/^\s*[┌┐└┘├┤┬┴┼╭╮╰╯─━═+\-]{3,}\s*$/.test(l))
    if (rawLines.length !== beforeLen) stats.bordersRemoved = true

    const nonEmpty = rawLines.filter((l) => l.trim().length > 0)
    const leftBorderCount = nonEmpty.filter((l) => /^\s*[│┃║▎▌▏]\s?/.test(l)).length
    const rightBorderCount = nonEmpty.filter((l) => /\s?[│┃║▕]\s*$/.test(l)).length

    if (nonEmpty.length > 0 && leftBorderCount / nonEmpty.length >= 0.5) {
      rawLines = rawLines.map((l) => l.replace(/^\s*[│┃║▎▌▏]\s?/, ''))
      stats.bordersRemoved = true
    }
    if (nonEmpty.length > 0 && rightBorderCount / nonEmpty.length >= 0.5) {
      rawLines = rawLines.map((l) => l.replace(/\s?[│┃║▕]\s*$/, ''))
      stats.bordersRemoved = true
    }
  }

  // 再次清理首尾空白行
  while (rawLines.length > 0 && rawLines[0].trim() === '') {
    rawLines.shift()
    stats.emptyLinesTrimmed++
  }
  while (rawLines.length > 0 && rawLines[rawLines.length - 1].trim() === '') {
    rawLines.pop()
    stats.emptyLinesTrimmed++
  }

  if (rawLines.length === 0) {
    return {
      output: '',
      meta: { rawLines: totalRawLines, detectedWrapWidth: 0, commonIndent: 0, stats },
      joinPoints: [],
      stages: [],
      validation: { valid: true, errors: [], warnings: [], summary: '' }
    }
  }

  // 10. 检测终端固定列宽（例如 205 列、120 列、80 列等）
  const lengthFreq = new Map()
  rawLines.forEach((line) => {
    if (line.length >= 50) {
      lengthFreq.set(line.length, (lengthFreq.get(line.length) || 0) + 1)
    }
  })
  let detectedWrapWidth = 0
  let maxFreq = 0
  for (const [len, freq] of lengthFreq.entries()) {
    if (freq >= 2 && (freq > maxFreq || (freq === maxFreq && len > detectedWrapWidth))) {
      maxFreq = freq
      detectedWrapWidth = len
    }
  }

  // 11. 计算公共前导缩进
  const nonEmptyIndents = rawLines
    .filter((l) => l.trim().length > 0)
    .map((l) => l.match(/^[ ]*/)[0].length)
  const commonIndent = nonEmptyIndents.length ? Math.min(...nonEmptyIndents) : 0

  // 12. 过滤单行/易读模式下的中间空行；智能多行模式保留空行语义
  const entries = rawLines
    .map((raw) => {
      const dedented = raw.slice(Math.min(commonIndent, raw.match(/^[ ]*/)[0].length))
      const trimmedEnd = dedented.trimEnd()
      const trimmed = dedented.trim()
      return {
        raw,
        rawLen: raw.length,
        dedented,
        trimmedEnd,
        trimmed,
        isEmpty: trimmed.length === 0,
        hadTrailingSpaces: raw.length > raw.trimEnd().length,
        extraLeadingSpaces: Math.max(0, raw.match(/^[ ]*/)[0].length - commonIndent)
      }
    })
    .filter((entry) => (opts.outputMode === 'multiline' ? true : !entry.isEmpty))

  // 13. 逐行分析连接策略（结合词法状态机）
  const lexer = createLexerState()
  const joinPoints = []
  const cleanedPieces = entries.map((e) => e.trimmed)

  for (let i = 0; i < entries.length - 1; i++) {
    const curr = entries[i]
    const next = entries[i + 1]

    // 同步词法状态到当前行末尾
    const stateBeforeEnd = scanStringWithLexer(curr.trimmed, lexer)
    const inSingleQuote = stateBeforeEnd.stack[stateBeforeEnd.stack.length - 1] === 'single'

    let defaultType = 'space'
    let reason = '按词折行补空格'

    // 情况 A：多行模式下遇到空行 -> 保留换行
    if (curr.isEmpty || next.isEmpty) {
      defaultType = 'newline'
      reason = '空行分隔'
    }
    // 情况 B：行尾显式反斜杠续行（非单引号内）
    else if (!inSingleQuote && endsWithUnescapedBackslash(curr.trimmedEnd)) {
      const withoutSlash = curr.trimmedEnd.slice(0, -1)
      const hadSpaceBeforeSlash = /\s$/.test(withoutSlash)
      cleanedPieces[i] = withoutSlash.trimEnd()
      stats.continuationsFixed++
      // 修正 lexer 的 escaped 状态（因为我们移除了行尾 \）
      lexer.escaped = false

      if (hadSpaceBeforeSlash) {
        defaultType = 'space'
        reason = '合并显式 \\ 续行'
      } else {
        defaultType = 'none'
        reason = '合并无空格 \\ 续行'
      }
    }
    // 情况 C：单行 / 易读模式 -> 合并所有折行
    else if (opts.outputMode === 'single' || opts.outputMode === 'pretty') {
      if (opts.wrapMode === 'char') {
        const hitWrapEdge =
          !curr.hadTrailingSpaces &&
          (detectedWrapWidth ? curr.rawLen >= detectedWrapWidth - 1 : curr.rawLen >= 72)
        const nextStartsNewToken =
          next.extraLeadingSpaces > 0 || /^(?:--?[a-zA-Z]|&&|\|\||\||;)/.test(next.trimmed)
        const currEndsTokenBoundary = /(?:&&|\|\||\||;|,|\s)$/.test(curr.trimmed)

        if (hitWrapEdge && !nextStartsNewToken && !currEndsTokenBoundary) {
          defaultType = 'none'
          reason = '检测到列宽硬截断，无缝拼接'
        } else {
          defaultType = 'space'
          reason = '检测到空白/参数边界，空格拼接'
        }
      } else {
        defaultType = 'space'
        reason = detectedWrapWidth && curr.rawLen === detectedWrapWidth
          ? `TUI ${detectedWrapWidth} 列折行，补单空格`
          : '按词折行，补单空格'
      }
    }
    // 情况 D：智能多行修复模式 -> 仅合并明显被折断的行
    else {
      const quoteOrGroupOpen = isLexerOpen(stateBeforeEnd)
      const endsWithOperator = /(?:&&|\|\||\||\|&)\s*$/.test(curr.trimmed)
      const nextStartsContinuation = /^(?:--?[a-zA-Z0-9]|&&|\|\||\|)/.test(next.trimmed)
      const isPaddedWrap =
        detectedWrapWidth > 0 && Math.abs(curr.rawLen - detectedWrapWidth) <= 1

      if (quoteOrGroupOpen || endsWithOperator || nextStartsContinuation || isPaddedWrap) {
        if (
          opts.wrapMode === 'char' &&
          !curr.hadTrailingSpaces &&
          next.extraLeadingSpaces === 0 &&
          !nextStartsContinuation &&
          !endsWithOperator
        ) {
          defaultType = 'none'
          reason = '智能续行（硬截断无缝拼接）'
        } else {
          defaultType = 'space'
          reason = quoteOrGroupOpen
            ? '引号/括号未闭合，自动合并'
            : endsWithOperator
              ? '行尾操作符未结束，自动合并'
              : nextStartsContinuation
                ? '下一行为参数/连接符续行'
                : `命中 ${detectedWrapWidth} 列固定折行`
        }
      } else {
        defaultType = 'newline'
        reason = '识别为独立命令行，保留换行'
      }
    }

    const isOverridden = Object.prototype.hasOwnProperty.call(overrides, i)
    const effectiveType = isOverridden ? overrides[i] : defaultType

    const leftText = cleanedPieces[i]
    const rightText = next.trimmed

    joinPoints.push({
      index: i,
      leftFull: leftText,
      rightFull: rightText,
      leftPreview: leftText.length > 28 ? '…' + leftText.slice(-28) : leftText,
      rightPreview: rightText.length > 28 ? rightText.slice(0, 28) + '…' : rightText,
      defaultType,
      effectiveType,
      isOverridden,
      reason: isOverridden ? '已手动微调' : reason
    })
  }

  // 14. 组装文本
  let assembled = ''
  for (let i = 0; i < cleanedPieces.length; i++) {
    const piece = opts.outputMode === 'multiline' && i > 0 && joinPoints[i - 1]?.effectiveType === 'newline'
      ? entries[i].trimmedEnd
      : cleanedPieces[i]

    assembled += piece
    if (i < joinPoints.length) {
      const jt = joinPoints[i].effectiveType
      if (jt === 'space') assembled += ' '
      else if (jt === 'newline') assembled += '\n'
    }
  }

  // 15. 可选：移除行首 Shell 提示符（$ / # / ❯ / user@host:~$）
  if (opts.stripPrompt) {
    const promptRegex = /^(?:[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+:[^\s$#]*\s*)?(?:\$|#|❯|➜)\s+/
    const lines = assembled.split('\n').map((line) => {
      // 避免误删 # 注释行：仅当不是纯注释描述或以 $ / ❯ / ➜ 开头，或 # 后紧跟常见命令时剥离
      if (/^(?:[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+:[^\s$#]*\s*)?(?:\$|❯|➜)\s+/.test(line)) {
        stats.promptRemoved = true
        return line.replace(promptRegex, '')
      }
      return line
    })
    assembled = lines.join('\n')
  }

  // 16. 可选：压缩引号外多余空格（逐行处理，保护多行结构与引号内文本）
  if (opts.collapseSpacesOutsideQuotes) {
    assembled = assembled
      .split('\n')
      .map((line) => (line.trim() ? collapseSpacesOutsideQuotes(line) : ''))
      .join('\n')
  }

  assembled = assembled.trim()

  // 17. 易读多行模式格式化
  let finalOutput = assembled
  if (opts.outputMode === 'pretty' && assembled) {
    finalOutput = formatPrettyMultiLine(assembled)
  }

  const stages = splitTopLevelStages(assembled)
  const validation = validateShellCommand(assembled, opts.outputMode)

  return {
    output: finalOutput,
    meta: {
      rawLines: totalRawLines,
      detectedWrapWidth,
      commonIndent,
      stats
    },
    joinPoints,
    stages,
    validation
  }
}

// ==================== 响应式计算与交互 ====================

const result = computed(() => processCommand(rawInput.value, options, joinOverrides))

const diagnosticTags = computed(() => {
  const s = result.value.meta.stats
  const tags = []
  if (result.value.joinPoints.length > 0) {
    const mergedCount = result.value.joinPoints.filter((j) => j.effectiveType !== 'newline').length
    if (mergedCount > 0) {
      tags.push({ text: `合并 ${mergedCount} 处折行`, color: 'blue' })
    }
  }
  if (result.value.meta.commonIndent > 0) {
    tags.push({ text: `去除 ${result.value.meta.commonIndent} 格公共缩进`, color: 'cyan' })
  }
  if (s.emptyLinesTrimmed > 0) {
    tags.push({ text: `清除 ${s.emptyLinesTrimmed} 行首尾空行`, color: 'default' })
  }
  if (s.continuationsFixed > 0) {
    tags.push({ text: `规范化 ${s.continuationsFixed} 处 \\ 续行`, color: 'geekblue' })
  }
  if (s.ansiRemoved > 0) {
    tags.push({ text: `剥离 ${s.ansiRemoved} 处 ANSI 颜色码`, color: 'purple' })
  }
  if (s.crRemoved > 0) {
    tags.push({ text: `清理 ${s.crRemoved} 处 \\r 回车符`, color: 'orange' })
  }
  if (s.invisibleRemoved > 0) {
    tags.push({ text: `清除 ${s.invisibleRemoved} 个零宽/不可见字符`, color: 'volcano' })
  }
  if (s.unicodeSpacesFixed > 0) {
    tags.push({ text: `修复 ${s.unicodeSpacesFixed} 个特殊空格`, color: 'gold' })
  }
  if (s.smartQuotesFixed > 0) {
    tags.push({ text: `修复 ${s.smartQuotesFixed} 个弯引号`, color: 'magenta' })
  }
  if (s.smartDashesFixed > 0) {
    tags.push({ text: `修复 ${s.smartDashesFixed} 个长破折号`, color: 'magenta' })
  }
  if (s.fencesRemoved) {
    tags.push({ text: '已移除 Markdown 围栏', color: 'green' })
  }
  if (s.bordersRemoved) {
    tags.push({ text: '已移除 TUI 边框线', color: 'green' })
  }
  if (s.promptRemoved) {
    tags.push({ text: '已移除命令提示符', color: 'green' })
  }
  return tags
})

async function copyText(text, successMsg = '已复制到剪贴板') {
  if (!text) return
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
    } else {
      // 兼容非 HTTPS 局域网环境
      const el = document.createElement('textarea')
      el.value = text
      el.setAttribute('readonly', '')
      el.style.position = 'fixed'
      el.style.top = '-9999px'
      document.body.appendChild(el)
      el.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(el)
      if (!ok) throw new Error('execCommand copy failed')
    }
    message.success(successMsg)
    return true
  } catch {
    message.error('复制失败，请手动选中结果复制')
    return false
  }
}

async function copyOutput() {
  const ok = await copyText(result.value.output, '修复后的命令已复制，可直接粘贴到终端')
  if (ok) {
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 1800)
  }
}

async function pasteFromClipboard() {
  try {
    if (!navigator.clipboard || !navigator.clipboard.readText) {
      message.warning('当前浏览器环境不支持一键读取剪贴板，请在左侧输入框直接按 Ctrl+V / Cmd+V')
      return
    }
    const text = await navigator.clipboard.readText()
    if (!text) {
      message.info('剪贴板为空')
      return
    }
    rawInput.value = text
    message.success('已粘贴并完成修复')
    if (options.autoCopyOnPaste) {
      setTimeout(() => {
        if (result.value.output) copyOutput()
      }, 50)
    }
  } catch {
    message.warning('未获得剪贴板读取权限，请直接在左侧输入框按 Ctrl+V / Cmd+V')
  }
}

function handleInputPaste() {
  if (options.autoCopyOnPaste) {
    setTimeout(() => {
      if (result.value.output) copyOutput()
    }, 80)
  }
}

function clearAll() {
  rawInput.value = ''
  resetOverrides()
}

function loadExample() {
  rawInput.value = [
    '                                                                                                                                                                                                             ',
    '    export SSH_KEY="$HOME/.ssh/id_ed25519" && bash ebpf/deploy.sh 192.255.213.220 --no-default && ssh -i "$SSH_KEY" root@192.255.213.220 \'PID=$(bpftool -j prog show name ap_cong_control | python3 -c "import  ',
    '    sys,json; print(json.load(sys.stdin)[-1][\\"id\\"])"); echo "=== Linux $(uname -r) prog_id=$PID BPF Stack Frames ==="; bpftool prog dump xlated id "$PID" | python3 -c "import sys,re; fn=\\"root\\"; m={};     ',
    '    fp=None; [((fn:=(x.group(1) if (x:=re.search(r\\"(\\w+)\\s*\\(\\",l)) else fn)),m.setdefault(fn,0),(fp:=None)) if re.match(r\\"^[a-zA-Z_].*\\):$\\",l.strip()) else ((fp:=x.group(1)) if                            ',
    '    (x:=re.search(r\\"(r\\d+)\\s*=\\s*r10\\",l)) else None, m.__setitem__(fn,max(m.get(fn,0),int(x.group(1),0))) if (fp and (x:=re.search(rf\\"{fp}\\s*\\+=\\s*-(0x[0-9a-f]+|\\d+)\\",l))) else None,                      ',
    '    m.__setitem__(fn,max(m.get(fn,0),int(x.group(1),0))) if (x:=re.search(r\\"r10\\s*-\\s*(0x[0-9a-f]+|\\d+)\\",l)) else None) for l in sys.stdin]; [print(f\\"{k:30s} {v:3d}B\\") for k,v in                          ',
    '    sorted(m.items(),key=lambda kv:-kv[1])]; r=m.get(\\"ap_cong_control\\",0); l=max((v for k,v in m.items() if k!=\\"ap_cong_control\\"),default=0); r32=((r+31)//32)*32; print(f\\"MAX 2-CALL COMBINED (32B-aligned',
    '    caller): {r32}B + {l}B = {r32+l}B\\")"\' && bash ebpf/deploy.sh 23.94.73.131 --no-default && bash lab/run_remote.sh 23.94.73.131 m51-fix-check2                                                               ',
    '    --scenarios=high_loss_25,ipv6_single_path_loss,ipv6_plb,ext_shallow_cong_20f,isp_trtcm_burst_clamp,policer_wall --algos ap,bbr --rounds 1 --bpf-stats                                                       '
  ].join('\n')
  message.success('已载入示例命令并自动修复')
}
</script>

<style scoped>
.cmd-tool-page {
  max-width: 1440px;
  margin: 0 auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 12px;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.title-row h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
}

.title-icon {
  font-size: 22px;
  color: #1677ff;
}

.subtitle {
  margin: 6px 0 0;
  color: #666;
  font-size: 13px;
}

.control-card,
.panel-card {
  border-radius: 10px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}

.control-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.control-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.control-label {
  font-size: 13px;
  color: #555;
  font-weight: 500;
}

.advanced-options {
  width: 260px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.opt-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  color: #333;
}

.panel-title {
  font-weight: 600;
  font-size: 14px;
}

.stat-text {
  font-size: 12px;
  color: #888;
}

.code-textarea {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace;
  font-size: 12.5px;
  line-height: 1.55;
  white-space: pre;
  overflow-x: auto;
  background: #fafafa;
  border-radius: 6px;
}

.diag-bar {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px dashed #eee;
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 6px;
}

.diag-label {
  font-size: 12px;
  color: #666;
  line-height: 22px;
}

.output-terminal {
  min-height: 262px;
  max-height: 430px;
  overflow: auto;
  background: #14171f;
  color: #e6edf3;
  border-radius: 8px;
  padding: 14px;
  border: 1px solid #262c3a;
}

.output-terminal.is-empty {
  display: flex;
  align-items: center;
  justify-content: center;
}

.output-pre {
  margin: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace;
  font-size: 12.5px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-all;
  color: #e6edf3;
}

.empty-hint {
  color: #7d8590;
  font-size: 13px;
}

.validation-area {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.val-alert {
  border-radius: 6px;
}

.extra-collapse {
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  overflow: hidden;
}

.join-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.join-item {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 10px;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
  font-size: 12px;
}

.join-idx {
  font-weight: 600;
  color: #999;
  min-width: 24px;
}

.join-ctx {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  background: #fff;
  border: 1px solid #e8e8e8;
  padding: 2px 6px;
  border-radius: 4px;
  color: #262626;
  max-width: 280px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.join-badge {
  cursor: pointer;
  user-select: none;
  margin: 0;
}

.join-reason {
  color: #8c8c8c;
  margin-left: auto;
}

.stage-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.stage-item {
  border: 1px solid #f0f0f0;
  border-radius: 8px;
  padding: 10px 12px;
  background: #fafafa;
}

.stage-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}

.stage-code {
  margin: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-all;
  background: #14171f;
  color: #e6edf3;
  padding: 8px 10px;
  border-radius: 6px;
}
</style>