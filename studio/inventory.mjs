// 仅供已授权的隔离浏览器 page.evaluate(captureInventory, state) 使用。只读，不自动点击。
export function captureInventory(state, fragment) {
  if (typeof state !== 'string' || !state.trim()) throw Error('需要业务状态名')
  const rows = [],
    gaps = [],
    seen = new Map()
  function visit(root, prefix) {
    for (const e of root.querySelectorAll('*')) {
      const tag = e.localName,
        attr = (k) => e.getAttribute(k),
        role = attr('role') || '',
        type = (attr('type') || '').toLowerCase(),
        popup = attr('aria-haspopup'),
        css = fragment ? {} : getComputedStyle(e),
        rect = fragment ? null : e.getBoundingClientRect()
      const parent = e.parentElement,
        path =
          (seen.get(parent) || prefix) +
          '/' +
          tag +
          ':' +
          (Array.prototype.indexOf.call((parent || root).children, e) + 1)
      seen.set(e, path)
      if (e.shadowRoot) visit(e.shadowRoot, path + '::shadow')
      if (['iframe', 'canvas', 'object'].includes(tag))
        gaps.push({ path, reason: '嵌入或绘制内容需独立核对' })
      if (
        ['script', 'style', 'template', 'meta', 'head', 'link', 'title', 'noscript'].includes(tag) ||
        type === 'hidden'
      )
        continue
      const hidden = fragment
        ? !!e.closest('[hidden],dialog:not([open]),[aria-hidden=true]')
        : !rect.width || !rect.height || css.visibility !== 'visible' || e.closest('[hidden]') !== null
      const group = e.closest(
        '[role=listbox],[role=menu],[role=tablist],[role=dialog],dialog,form,table,[role=grid],[role=tree]',
      )
      let slug,
        reason,
        review = false
      const set = (s, r, q = false) => {
        slug = s
        reason = r
        review = q
      }
      // A popup role alone doesn't identify its contents. Follow only this control's own IDREF.
      const slot = attr('data-slot')
      const panel = attr('aria-controls') ? root.getElementById(attr('aria-controls')) : null
      const panelRole = panel?.getAttribute('role')
      const hasCalendar = panel?.querySelector('[data-slot=calendar]')
      const dateField =
        (slot === 'popover-trigger' || popup === 'dialog') &&
        /^(?:选择日期|请选择日期|选择日期范围)$/.test((attr('aria-label') || e.textContent).trim())
      let hint
      if ((slot === 'popover-trigger' || popup === 'dialog') && (hasCalendar || dateField))
        set(
          'date-picker',
          hasCalendar ? '关联面板包含日历，核实日期回写' : '日期触发器，待展开核实日历与范围',
          true,
        )
      else if (slot === 'alert-dialog-trigger' || panelRole === 'alertdialog') {
        set('modal', '需核对确认与取消动作', true)
        hint = 'AlertDialog'
      } else if (slot === 'tooltip-trigger' || panelRole === 'tooltip')
        set('tooltip', '核实悬停及键盘说明', true)
      else if (slot === 'popover-trigger' || slot === 'popover-content')
        set('popover', '锚定浮层，需展开核实内容和行为', true)
      else if (slot === 'drawer-trigger' || slot === 'sheet-trigger') {
        set('drawer', '核实侧边面板与抽屉手势', true)
        hint = slot === 'drawer-trigger' ? 'Drawer' : 'Sheet'
      } else if (slot === 'pagination') set('pagination', '页码与数据源需核实', true)
      else if (slot === 'alert') set('alert', '页内告警，核实状态', true)
      else if (role === 'alertdialog') set('modal', '确认对话框', true)
      else if (role === 'alert') set('alert', '动态告警，核实持续时间', true)
      else if (role === 'tooltip') set('tooltip', '说明性浮层', true)
      else if (role === 'progressbar' || tag === 'progress') set('progress', '进度范围', true)
      else if (role === 'slider') set('slider', '滑块', true)
      else if (role === 'spinbutton') set('input-number', '数字步进', true)
      else if (role === 'tree' || role === 'treeitem') set('tree', '树形层级', true)
      else if (role === 'radiogroup') set('radio', '单选组')
      else if (role === 'searchbox') set('input', '搜索字段', true)
      else if (role === 'tab' || role === 'tablist') set('tabs', role)
      else if (role === 'menu' || role.startsWith('menuitem')) set('dropdown', role, true)
      else if (role === 'listbox' || role === 'option' || tag === 'option')
        set('select', '选项或列表，核对所属字段', true)
      else if (tag === 'select') set('select', '原生选择', e.multiple)
      else if (role === 'switch') set('switch', role)
      else if (role === 'checkbox' || type === 'checkbox') set('checkbox', '勾选')
      else if (role === 'radio' || type === 'radio') set('radio', '单选')
      else if (tag === 'input' && e.autocomplete === 'one-time-code')
        set('verification-code', '验证码，需确认是否分格', true)
      else if (tag === 'input' && e.list) set('auto-complete', '关联候选列表')
      else if (role === 'combobox')
        set(tag === 'input' && !e.readOnly ? 'auto-complete' : 'select', '组合框，核对编辑及回写', true)
      else if (popup === 'menu' || popup === 'true') set('dropdown', '菜单触发，需验证命令', true)
      else if (popup === 'listbox') set('select', '选项触发，需验证回写', true)
      else if (
        popup === 'dialog' &&
        !slot &&
        !panelRole &&
        !attr('data-ce-component') &&
        !attr('data-component')
      ) {
        set(null, '触发器未展开，需核实浮层归属', true)
        hint = '弹层'
      } else if (popup === 'dialog' || tag === 'dialog' || role === 'dialog')
        set('modal', '核对弹窗、抽屉或锚定面板', true)
      else if (tag === 'a' && e.hasAttribute('href')) set('link', '链接目的地')
      else if (
        tag === 'button' ||
        role === 'button' ||
        (tag === 'input' && ['button', 'submit', 'reset', 'image'].includes(type))
      )
        set('button', '需验证动作、图标与弹层', true)
      else if (
        tag === 'input' ||
        tag === 'textarea' ||
        role === 'textbox' ||
        e.matches('[contenteditable=true]')
      )
        set(
          {
            number: 'input-number',
            file: 'upload',
            range: 'slider',
            date: 'date-picker',
            time: 'time-picker',
            color: 'color-picker',
          }[type] || 'input',
          '字段类型 ' + (type || tag),
          tag !== 'input' || type === 'password',
        )
      else if (tag === 'summary' || tag === 'details') set('collapse', '展开关系')
      else if (tag === 'table' || role === 'grid') set('table', '表格结构', role === 'grid')
      else if (tag === 'form' || role === 'form') set('form', '字段容器')
      else if (/^h[1-6]$/.test(tag) || role === 'heading')
        set('typography', '标题层级 ' + (attr('aria-level') || tag))
      else if (
        ['div', 'span'].includes(tag) &&
        !role &&
        [...e.classList].some((c) =>
          /(?:^|[-_])(select|combobox|dropdown)(?:[-_]?(?:trigger|selector))?$/i.test(c),
        )
      ) {
        set(null, '自绘选择入口，类名只供定位，核实点击结果', true)
        hint = '下拉框'
      } else if (attr('data-ce-component') || attr('data-component') || attr('data-slot'))
        set(null, '显式标注，需核对结构', true)
      else if (
        e.hasAttribute('onclick') ||
        e.hasAttribute('tabindex') ||
        e.hasAttribute('aria-expanded') ||
        (css.cursor === 'pointer' && parent && getComputedStyle(parent).cursor !== 'pointer')
      )
        set(null, '自绘或焦点入口', true)
      else if (
        !fragment &&
        !hidden &&
        e.childElementCount === 0 &&
        e.textContent.trim() &&
        parseFloat(css.fontSize) > parseFloat(getComputedStyle(document.body).fontSize)
      )
        set('typography', '大字需区分标题、指标或正文', true)
      else continue
      if (
        slug === 'button' &&
        !popup &&
        (attr('data-icon-shape') || (!e.textContent.trim() && e.querySelector('svg,img,[role=img]')))
      ) {
        hint = 'IconButton'
        reason = '纯图标操作，核实可访问名称及点击结果'
      }
      const componentName = attr('data-ce-component') || attr('data-component') || undefined
      const variant = attr('data-ce-variant') || attr('data-variant') || undefined
      const disabled = e.matches(':disabled,[aria-disabled=true]')
      rows.push({
        path,
        id: e.id || null,
        tag,
        role,
        type,
        slug,
        reason,
        review,
        hidden,
        componentName,
        variant,
        state: disabled ? 'disabled' : attr('aria-invalid') === 'true' ? 'error' : undefined,
        multiline: tag === 'textarea' || attr('aria-multiline') === 'true',
        multiple: !!e.multiple,
        slot: hint || (slug ? undefined : slot || undefined),
        popup,
        conflict: !!(
          (attr('data-ce-component') && attr('data-component') && componentName !== attr('data-component')) ||
          (attr('data-ce-variant') && attr('data-variant') && variant !== attr('data-variant'))
        ),
        group: group && group !== e ? seen.get(group) : null,
        controls: attr('aria-controls'),
        expanded: attr('aria-expanded'),
        disabled,
        box: rect ? [rect.x, rect.y, rect.width, rect.height] : undefined,
      })
    }
  }
  visit(fragment || document, '')
  return {
    state,
    rows,
    gaps,
    scope:
      '布局框候选，非可见性证明；委托、遮挡、关闭的 Shadow DOM 与未到达分支需外部查漏。路径仅本快照有效。',
  }
}
