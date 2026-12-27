const { shell } = require('electron');
const { execFile } = require('node:child_process');
const path = require('node:path');
const { promisify } = require('node:util');

const run = promisify(execFile);
const windows = process.env.SystemRoot || 'C:\Windows';
const powerShell = path.join(windows, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');

const aliases = new Map([
  ['this-pc', 'this-pc'], ['this pc', 'this-pc'], ['my computer', 'this-pc'],
  ['chrome', 'chrome'], ['google chrome', 'chrome'],
  ['display-settings', 'display-settings'], ['display settings', 'display-settings'],
  ['calculator', 'calculator'], ['calc', 'calculator'],
  ['whatsapp', 'whatsapp'], ['whatsapp-desktop', 'whatsapp-desktop'], ['whatsapp desktop', 'whatsapp-desktop'],
]);

const launchScripts = {
  'this-pc': String.raw`
    $shell = New-Object -ComObject Shell.Application
    $shell.Open('shell:MyComputerFolder')
    for ($i = 0; $i -lt 16; $i++) {
      Start-Sleep -Milliseconds 250
      foreach ($window in $shell.Windows()) {
        try {
          if ($window.FullName -like '*\explorer.exe' -and (
            $window.LocationName -eq 'This PC' -or
            $window.LocationURL -like '*20D04FE0-3AEA-1069-A2D8-08002B30309D*' -or
            $window.Document.Folder.Self.Path -like '*20D04FE0-3AEA-1069-A2D8-08002B30309D*'
          )) { 'opened'; exit 0 }
        } catch {}
      }
    }
    'unverified'
  `,
  chrome: String.raw`
    $locations = @(
      'HKCU:\Software\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe',
      'HKLM:\Software\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe'
    )
    $candidates = @($locations | ForEach-Object {
      $entry = Get-Item -LiteralPath $_ -ErrorAction SilentlyContinue
      if ($entry) { $entry.GetValue('') }
    })
    foreach ($base in @($env:ProgramFiles, [Environment]::GetEnvironmentVariable('ProgramFiles(x86)'), $env:LOCALAPPDATA)) {
      if ($base) { $candidates += (Join-Path $base 'Google\Chrome\Application\chrome.exe') }
    }
    $chrome = $candidates | Where-Object { $_ -and (Test-Path -LiteralPath $_ -PathType Leaf) } | Select-Object -First 1
    if (!$chrome) { 'missing'; exit 0 }
    Start-Process -FilePath $chrome -ArgumentList '--new-window','about:blank' -ErrorAction Stop
    'opened'
  `,
  calculator: String.raw`
    Start-Process -FilePath (Join-Path $env:SystemRoot 'System32\calc.exe') -ErrorAction Stop
    'opened'
  `,
  whatsapp: String.raw`
    $entry = Get-StartApps | Where-Object { $_.Name -match '^WhatsApp( Desktop)?$' } | Select-Object -First 1
    if ($entry) {
      (New-Object -ComObject Shell.Application).Open('shell:AppsFolder\' + $entry.AppID)
      'opened'; exit 0
    }
    if (Test-Path -LiteralPath 'Registry::HKEY_CLASSES_ROOT\whatsapp') {
      Start-Process 'whatsapp:' -ErrorAction Stop
      'opened'; exit 0
    }
    'missing'
  `,
};

const names = {
  'this-pc': 'This PC', 'display-settings': 'Display Settings', chrome: 'Google Chrome', calculator: 'Calculator',
  whatsapp: 'WhatsApp', 'whatsapp-desktop': 'WhatsApp Desktop',
};

const launchInstalledApp = String.raw`
  [Console]::OutputEncoding = [Text.Encoding]::UTF8
  $ErrorActionPreference = 'Stop'
  $requestedName = $env:CORTEXA_REQUESTED_APP_NAME
  $matches = @(Get-StartApps | Where-Object {
    ($_.Name.Normalize([Text.NormalizationForm]::FormKC).Trim() -replace '\s+', ' ') -ieq $requestedName
  } | Sort-Object AppID -Unique)
  if (!$matches.Count) { 'missing'; exit 0 }
  if ($matches.Count -gt 1) { 'ambiguous'; exit 0 }

  $folder = (New-Object -ComObject Shell.Application).NameSpace('shell:AppsFolder')
  $entry = $folder.ParseName($matches[0].AppID)
  if (!$entry) { 'unverified'; exit 0 }
  $entry.InvokeVerb('open')
  'opened'
`;

async function openWindowsApp(appName) {
  const requestedName = typeof appName === 'string' ? appName.normalize('NFKC').trim().replace(/\s+/g, ' ') : '';
  if (!requestedName || requestedName.length > 100 || !/^[\p{L}\p{M}\p{N} .+&'()_-]+$/u.test(requestedName)) {
    return { success: false, error: 'Provide the application name as shown in the Windows Start menu.' };
  }
  if (process.platform !== 'win32') return { success: false, error: 'This launcher requires Windows.' };

  const target = aliases.get(requestedName.toLowerCase());
  const name = target ? names[target] : requestedName;
  const script = target ? launchScripts[target === 'whatsapp-desktop' ? 'whatsapp' : target] : launchInstalledApp;
  const installedName = requestedName.toLowerCase() === 'windows settings' ? 'Settings' : requestedName;
  try {
    if (target === 'display-settings') {
      await shell.openExternal('ms-settings:display');
      return { success: true, result: 'Opened Windows Display Settings.' };
    }
    const { stdout } = await run(powerShell, ['-NoProfile', '-NonInteractive', '-Command', script], {
      timeout: 15000,
      windowsHide: true,
      env: { ...process.env, CORTEXA_REQUESTED_APP_NAME: installedName },
    });
    const status = stdout.trim();
    if (status === 'opened') {
      return { success: true, result: target === 'this-pc' ? 'This PC is open.' : `Sent the launch request for ${name} to Windows.` };
    }
    if (status === 'missing' && target === 'whatsapp') {
      await shell.openExternal('https://web.whatsapp.com/');
      return { success: true, result: 'WhatsApp Desktop is unavailable. Opened WhatsApp Web in your browser.' };
    }
    if (status === 'missing') return { success: false, error: `${name} was not found in Windows Start.` };
    if (status === 'ambiguous') return { success: false, error: `More than one Start menu entry is named ${name}.` };
    return { success: false, error: `Windows could not confirm that ${name} opened.` };
  } catch (error) {
    console.warn('[DesktopManager] App launch failed:', name, error.code || error.name);
    return { success: false, error: `Windows could not open ${name}.` };
  }
}

module.exports = { openWindowsApp };
