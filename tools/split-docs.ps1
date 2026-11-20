<#
  split-docs.ps1 —— 把根目录的《设计文档.md》按"层 + 章"拆到 main/docs 下。

  用法：
      powershell -NoProfile -ExecutionPolicy Bypass -File main\tools\split-docs.ps1

  规则：
    · 只搬运内容，不重写正文；标题层级由 H2 提升为 H1、H3 提升为 H2。
    · 章节编号保持不变（第 5 章仍是 5.x），因此"见 5.4"这类引用在拆分后依然有效。
    · 每个文件自动追加"相关章节（跨文件）"链接；README 自动汇总索引与目录树。
#>

$ErrorActionPreference = 'Stop'

$scriptDir = $PSScriptRoot
if (-not $scriptDir) { $scriptDir = 'D:\AIProject\008\main\tools' }
$mainDir = Split-Path -Parent $scriptDir
$projDir = Split-Path -Parent $mainDir

$sourcePath = Join-Path $projDir '设计文档.md'
$outRoot    = Join-Path $mainDir 'docs'

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

if (-not (Test-Path -LiteralPath $sourcePath)) { throw "找不到源文件：$sourcePath" }

$lines = [IO.File]::ReadAllLines($sourcePath, [Text.Encoding]::UTF8)

# ---------------- 1. 解析：前言行 + 各章正文 ----------------
$preamble = New-Object System.Collections.Generic.List[string]
$sections = New-Object System.Collections.Generic.List[object]
$current  = $null
$inFence  = $false

foreach ($line in $lines) {
    $isFence = ($line -match '^```')
    if ($isFence) { $inFence = -not $inFence }

    if ((-not $inFence) -and (-not $isFence) -and ($line -match '^##\s+(.+?)\s*$')) {
        $heading = $matches[1]
        $number  = $null
        $title   = $heading
        if ($heading -match '^(\d+)\.\s*(.+)$') {
            $number = $matches[1]; $title = $matches[2].Trim()
        } elseif ($heading -match '^附录\s*([A-Z])\s*[：:]\s*(.+)$') {
            $number = $matches[1]; $title = $matches[2].Trim()
        }
        $current = [pscustomobject]@{
            Number = $number
            Title  = $title
            Body   = (New-Object System.Collections.Generic.List[string])
        }
        [void]$sections.Add($current)
        [void]$current.Body.Add($line)
        continue
    }

    if ($current) { [void]$current.Body.Add($line) } else { [void]$preamble.Add($line) }
}

if ($sections.Count -eq 0) { throw "没有解析到任何章节，检查源文件标题层级" }

# ---------------- 2. 小节标题表（用于跨文件链接的锚文本） ----------------
$subTitles = @{}
$tmpFence  = $false
foreach ($s in $sections) {
    foreach ($l in $s.Body) {
        if ($l -match '^```') { $tmpFence = -not $tmpFence; continue }
        if ((-not $tmpFence) -and ($l -match '^###\s+(\d+\.\d+)\s+(.+?)\s*$')) {
            $subTitles[$matches[1]] = $matches[2]
        }
    }
}

# ---------------- 3. 命名、归层 ----------------
function Get-LayerId([string]$number) {
    if ($number -match '^\d+$') {
        $n = [int]$number
        if ($n -le 3)  { return '01-requirements' }
        if ($n -le 8)  { return '02-design' }
        if ($n -le 10) { return '03-quality' }
        return '04-delivery'
    }
    return '05-appendix'
}

function Get-FileTitle([string]$title) {
    $t = $title -replace '`', ''
    $t = $t -replace '（[^）]*）', ''
    $t = $t -replace '\([^)]*\)', ''
    $t = $t -replace '[\\/:*?"<>|]', '-'
    $t = $t.Trim()
    if (-not $t) { $t = '未命名' }
    return $t
}

function Get-Prefix([string]$number) {
    if ($number -match '^\d+$') { return ('{0:D2}' -f [int]$number) }
    return $number
}

$docs = @()
foreach ($s in $sections) {
    $layerId  = Get-LayerId $s.Number
    $fileName = (Get-Prefix $s.Number) + '-' + (Get-FileTitle $s.Title) + '.md'
    $docs += [pscustomobject]@{
        Number = [string]$s.Number
        Title  = $s.Title
        Layer  = $layerId
        File   = $fileName
        Rel    = ($layerId + '/' + $fileName)
        Body   = $s.Body
    }
}

$chapterDoc = @{}
foreach ($d in $docs) { $chapterDoc[$d.Number] = $d }

$subDoc = @{}
foreach ($k in $subTitles.Keys) {
    $chap = ($k -split '\.')[0]
    if ($chapterDoc.ContainsKey($chap)) { $subDoc[$k] = $chapterDoc[$chap] }
}

$layerMeta = [ordered]@{
    '01-requirements' = @{ Name = '需求层'; Reader = '所有人（先读）'; Desc = '题目与要求、术语约定、需求分析与验收口径' }
    '02-design'       = @{ Name = '设计层'; Reader = '开发、评审';     Desc = '架构、数据库、接口、关键流程与前端' }
    '03-quality'      = @{ Name = '质量层'; Reader = '开发、测试';     Desc = '安全、性能与测试用例' }
    '04-delivery'     = @{ Name = '交付层'; Reader = '交付、答辩';     Desc = '部署、提交物、进度与风险' }
    '05-appendix'     = @{ Name = '附录层'; Reader = '开发（查阅）';   Desc = '建表脚本、演示数据、本地速查' }
}

$summaries = @{
    '1'  = '题目、要求逐条拆解、评分权重与设计策略'
    '2'  = '术语定义与全局约定（金额、时间、主键、软删除）'
    '3'  = '角色、用例、功能矩阵、非功能需求与约束'
    '4'  = '架构拓扑、技术选型、工程目录、统一响应约定'
    '5'  = 'ER 图、表结构、索引、订单状态机、一致性'
    '6'  = '顾客端与管理端接口清单、报文示例'
    '7'  = '注册登录、下单、支付、邮件、订单跟踪、报表 SQL'
    '8'  = '路由页面、状态管理、交互约定、页面草图'
    '9'  = '越权、注入、XSS、幂等、性能与可用性'
    '10' = '26 条功能用例、非功能用例、验收清单'
    '11' = '目标环境、部署八步、三个月可用性、备份'
    '12' = '仓库内容要求、readme 模板、报告章节映射'
    '13' = '第 13–18 周里程碑'
    '14' = '风险清单与应对'
    'A'  = '完整建表脚本 schema.sql'
    'B'  = '演示账号与演示数据要求'
    'C'  = '本地开发速查命令'
}

# ---------------- 4. 工具函数 ----------------
function ConvertTo-Demoted($bodyLines) {
    # 章标题 H2 -> H1，小节 H3 -> H2；代码块内不动
    $out   = New-Object System.Collections.Generic.List[string]
    $fence = $false
    foreach ($l in $bodyLines) {
        if ($l -match '^```') { $fence = -not $fence; [void]$out.Add($l); continue }
        if ((-not $fence) -and ($l -match '^(#{1,6})(\s.*)$')) {
            $hashes = $matches[1]
            $rest   = $matches[2]
            if ($hashes.Length -gt 1) { [void]$out.Add($hashes.Substring(1) + $rest) }
            else                      { [void]$out.Add($l) }
        } else {
            [void]$out.Add($l)
        }
    }
    return ,$out.ToArray()
}

function Trim-Tail($bodyLines) {
    $list = New-Object System.Collections.Generic.List[string]
    foreach ($x in $bodyLines) { [void]$list.Add($x) }
    while ($list.Count -gt 0) {
        $last = $list[$list.Count - 1].Trim()
        if ($last -eq '' -or $last -eq '---') { $list.RemoveAt($list.Count - 1) } else { break }
    }
    return ,$list.ToArray()
}

function Get-RelLink([string]$fromRel, [string]$toRel) {
    $fromLayer = ($fromRel -split '/')[0]
    $toLayer   = ($toRel   -split '/')[0]
    $toName    = ($toRel   -split '/')[1]
    if ($fromLayer -eq $toLayer) { return ('./' + $toName) }
    return ('../' + $toLayer + '/' + $toName)
}

function Get-PositionText([string]$number, [int]$totalChapters) {
    if ($number -match '^\d+$') { return ('全文第 ' + $number + ' 章（共 ' + $totalChapters + ' 章）') }
    return ('全文附录 ' + $number)
}

# ---------------- 5. 写章节文件 ----------------
$totalChapters = ($docs | Where-Object { $_.Number -match '^\d+$' }).Count
$written = New-Object System.Collections.Generic.List[string]

foreach ($d in $docs) {
    $body = ConvertTo-Demoted $d.Body
    $body = Trim-Tail $body
    if ($body.Count -eq 0) { continue }

    $head = $body[0]
    $rest = @()
    if ($body.Count -gt 1) { $rest = $body[1..($body.Count - 1)] }
    # 去掉正文开头的空行，避免标题与说明块之间出现双空行
    $trimmedRest = New-Object System.Collections.Generic.List[string]
    $started = $false
    foreach ($l in $rest) {
        if (-not $started -and $l.Trim() -eq '') { continue }
        $started = $true
        [void]$trimmedRest.Add($l)
    }
    $rest = $trimmedRest.ToArray()

    $content = New-Object System.Collections.Generic.List[string]
    [void]$content.Add($head)
    [void]$content.Add('')
    [void]$content.Add(('> **分层**：{0}（`{1}`）｜ **位置**：{2}' -f $layerMeta[$d.Layer].Name, $d.Layer, (Get-PositionText $d.Number $totalChapters)))
    [void]$content.Add('> **索引**：[docs/README.md](../README.md)　**全文合并版**：[设计文档.md](../../../设计文档.md)')
    [void]$content.Add('')
    foreach ($l in $rest) { [void]$content.Add($l) }

    # 跨文件引用
    $text   = ($rest -join "`n")
    $targets = [ordered]@{}
    foreach ($m in [regex]::Matches($text, '(?<![\d.])(\d{1,2})\.(\d)(?![\d.])')) {
        $key = $m.Groups[1].Value + '.' + $m.Groups[2].Value
        if (-not $subDoc.ContainsKey($key)) { continue }
        $t = $subDoc[$key]
        if ($t.Rel -eq $d.Rel) { continue }
        if (-not $targets.Contains($key)) { $targets[$key] = $t }
    }

    if ($targets.Count -gt 0) {
        [void]$content.Add('')
        [void]$content.Add('---')
        [void]$content.Add('')
        [void]$content.Add('## 相关章节（跨文件）')
        [void]$content.Add('')
        $orderedKeys = $targets.Keys | Sort-Object { [int](($_ -split '\.')[0]) }, { [int](($_ -split '\.')[1]) }
        foreach ($k in $orderedKeys) {
            $t = $targets[$k]
            [void]$content.Add(('- [第 {0} 节 · {1}]({2})' -f $k, $subTitles[$k], (Get-RelLink $d.Rel $t.Rel)))
        }
    }

    $dir = Join-Path $outRoot $d.Layer
    if (-not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
    $path = Join-Path $dir $d.File
    [IO.File]::WriteAllText($path, (($content -join "`n") + "`n"), $utf8NoBom)
    [void]$written.Add($d.Rel)
}

# ---------------- 6. 写 README 索引 ----------------
$rd = New-Object System.Collections.Generic.List[string]
[void]$rd.Add('# 在线购物网站 设计文档（分层版）')
[void]$rd.Add('')
foreach ($p in $preamble) {
    $t = $p.Trim()
    if (-not $t) { continue }
    if ($t -eq '---') { continue }
    if ($t -match '^#\s') { continue }
    [void]$rd.Add($t)
}
[void]$rd.Add('> **分层版**：本目录（`main/docs/`）　**全文合并版**：[设计文档.md](../../设计文档.md)')
[void]$rd.Add('')
[void]$rd.Add(('本目录把整篇设计文档按“需求 → 设计 → 质量 → 交付 → 附录”五层拆成 {0} 个章节文件，每页只讲一件事，便于分工阅读与逐章拼报告；章节编号与全文版完全一致，因此正文里的“见 5.4”在拆分后仍然对得上。' -f $docs.Count))
[void]$rd.Add('')
[void]$rd.Add('## 分层结构')
[void]$rd.Add('')
[void]$rd.Add('```text')
[void]$rd.Add('main/docs/')
[void]$rd.Add('├── README.md')
$layerIds = @($layerMeta.Keys)
for ($i = 0; $i -lt $layerIds.Count; $i++) {
    $lid = $layerIds[$i]
    $isLastLayer = ($i -eq $layerIds.Count - 1)
    $files = @($docs | Where-Object { $_.Layer -eq $lid })
    $branch = '├── '
    if ($isLastLayer) { $branch = '└── ' }
    [void]$rd.Add($branch + $lid + '/')
    $pad = '│   '
    if ($isLastLayer) { $pad = '    ' }
    for ($j = 0; $j -lt $files.Count; $j++) {
        $isLastFile = ($j -eq $files.Count - 1)
        $fb = '├── '
        if ($isLastFile) { $fb = '└── ' }
        [void]$rd.Add($pad + $fb + $files[$j].File)
    }
}
[void]$rd.Add('```')

[void]$rd.Add('')
[void]$rd.Add('## 分层说明')
[void]$rd.Add('')
[void]$rd.Add('| 层 | 目录 | 收录章节 | 读者 |')
[void]$rd.Add('| --- | --- | --- | --- |')
foreach ($lid in $layerIds) {
    $chaps = @($docs | Where-Object { $_.Layer -eq $lid } | ForEach-Object {
        if ($_.Number -match '^\d+$') { $_.Number } else { '附录 ' + $_.Number }
    })
    [void]$rd.Add(('| {0} | `{1}/` | {2} | {3} |' -f $layerMeta[$lid].Name, $lid, ($chaps -join '、'), $layerMeta[$lid].Reader))
}

[void]$rd.Add('')
[void]$rd.Add('## 章节索引')
[void]$rd.Add('')
[void]$rd.Add('| 编号 | 章节 | 文件 | 内容 |')
[void]$rd.Add('| --- | --- | --- | --- |')
$ordered = $docs | Sort-Object {
    if ($_.Number -match '^\d+$') { [int]$_.Number } else { 100 + [int][char]$_.Number }
}
foreach ($d in $ordered) {
    $label = $d.Number
    if ($d.Number -notmatch '^\d+$') { $label = '附录 ' + $d.Number }
    $summary = ''
    if ($summaries.ContainsKey($d.Number)) { $summary = $summaries[$d.Number] }
    [void]$rd.Add(('| {0} | {1} | [{2}](./{3}) | {4} |' -f $label, $d.Title, $d.File, $d.Rel, $summary))
}

[void]$rd.Add('')
[void]$rd.Add('## 三条阅读路径')
[void]$rd.Add('')
[void]$rd.Add('| 目的 | 顺序 |')
[void]$rd.Add('| --- | --- |')
[void]$rd.Add('| 快速评审 / 答辩 | 本页 → 第 1 章（要求与验收）→ 第 10 章（测试与验收清单）→ 第 11 章（部署与线上地址） |')
[void]$rd.Add('| 照着实现 | 第 4 章（架构与目录）→ 第 5 章（数据库）→ 第 6 章（接口）→ 第 7 章（流程）→ 第 8 章（前端）→ 第 9 章（安全） |')
[void]$rd.Add('| 拼实验报告 | 第 12 章「报告章节映射」按表取用，每章正文即对应小节内容 |')

[void]$rd.Add('')
[void]$rd.Add('## 维护约定')
[void]$rd.Add('')
[void]$rd.Add('1. **唯一事实来源是根目录的 [设计文档.md](../../设计文档.md)**；本目录文件由脚本生成，直接编辑会在下次生成时被覆盖。')
[void]$rd.Add('2. 改完源文档后重新生成：')
[void]$rd.Add('')
[void]$rd.Add('   ```bash')
[void]$rd.Add('   powershell -NoProfile -ExecutionPolicy Bypass -File main\tools\split-docs.ps1')
[void]$rd.Add('   ```')
[void]$rd.Add('')
[void]$rd.Add('3. 章节编号与全文保持一致（第 5 章仍是 5.1–5.6），所以正文里"见 5.4"这类引用在拆分后照样能对上；每个文件末尾会自动列出跨文件的相关章节。')
[void]$rd.Add('4. 归层规则：1–3 章 → `01-requirements`，4–8 章 → `02-design`，9–10 章 → `03-quality`，11–14 章 → `04-delivery`，附录 → `05-appendix`。新增章节按编号自动归层。')
[void]$rd.Add('')
[void]$rd.Add('---')
[void]$rd.Add('')
[void]$rd.Add(('生成时间：{0}　｜　共 {1} 个章节文件' -f (Get-Date -Format 'yyyy-MM-dd HH:mm'), $docs.Count))

$readmePath = Join-Path $outRoot 'README.md'
[IO.File]::WriteAllText($readmePath, (($rd -join "`n") + "`n"), $utf8NoBom)

# ---------------- 7. 汇总 ----------------
'out  = ' + $outRoot
'readme = ' + $readmePath
'files = ' + $docs.Count
$written | ForEach-Object { '  ' + $_ }
