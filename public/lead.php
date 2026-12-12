<?php
// Приём заявок с сайта: письмо на почту + (по желанию) сообщение в Telegram.
// ===== НАСТРОЙКИ =====
$EMAIL_TO   = 'ecohomeclining@mail.ru';
$EMAIL_FROM = 'no-reply@' . preg_replace('/^www\./', '', $_SERVER['HTTP_HOST'] ?? 'localhost');
// Telegram: создать бота у @BotFather, добавить его в чат менеджеров, вписать токен и chat_id.
$TG_TOKEN   = '';
$TG_CHAT_ID = '';
// =====================

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); echo json_encode(['ok' => false]); exit; }
// Ловушка для ботов: скрытое поле должно быть пустым
if (!empty($_POST['website'])) { echo json_encode(['ok' => true]); exit; }

function f($k, $max = 500) { return trim(mb_substr(strip_tags((string)($_POST[$k] ?? '')), 0, $max)); }

$phone = f('phone', 30);
if (strlen(preg_replace('/\D/', '', $phone)) !== 11) { http_response_code(422); echo json_encode(['ok' => false, 'error' => 'phone']); exit; }

// Простейшее ограничение частоты: не чаще раза в 20 секунд с одного IP
$ip = $_SERVER['REMOTE_ADDR'] ?? '';
$lock = sys_get_temp_dir() . '/lead_' . md5($ip);
if (is_file($lock) && time() - filemtime($lock) < 20) { echo json_encode(['ok' => true]); exit; }
@touch($lock);

$rows = [
  'Город'     => f('city', 50),
  'Телефон'   => $phone,
  'Имя'       => f('name', 100),
  'Услуга'    => f('service', 200),
  'Помещение' => trim(f('object', 50) . ' ' . (f('area', 10) ? f('area', 10) . ' м²' : '')),
  'Расчёт'    => f('calc', 1500),
  'Страница'  => f('page', 300),
  'Вход'      => f('landing', 300),
  'Откуда'    => f('referrer', 300),
];
foreach (['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'yclid'] as $k) {
  if (f($k)) $rows[$k] = f($k, 200);
}
$rows = array_filter($rows, fn($v) => $v !== '');

$text = "Новая заявка с сайта\n\n";
foreach ($rows as $k => $v) $text .= "$k: $v\n";
$text .= "\nВремя: " . date('d.m.Y H:i');

$sent = false;

if ($TG_TOKEN && $TG_CHAT_ID) {
  $ch = curl_init("https://api.telegram.org/bot{$TG_TOKEN}/sendMessage");
  curl_setopt_array($ch, [
    CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 8,
    CURLOPT_POSTFIELDS => ['chat_id' => $TG_CHAT_ID, 'text' => $text, 'disable_web_page_preview' => 'true'],
  ]);
  $res = curl_exec($ch);
  $sent = $res && (json_decode($res, true)['ok'] ?? false);
  curl_close($ch);
}

if ($EMAIL_TO) {
  $subject = '=?UTF-8?B?' . base64_encode('Заявка с сайта: ' . ($rows['Город'] ?? '') . ' — ' . $phone) . '?=';
  $headers = "From: {$EMAIL_FROM}\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: 8bit";
  $sent = @mail($EMAIL_TO, $subject, $text, $headers) || $sent;
}

// Резервная копия всех заявок (папка закрыта от просмотра в .htaccess)
$dir = __DIR__ . '/leads';
if (!is_dir($dir)) { @mkdir($dir, 0750); @file_put_contents($dir . '/.htaccess', "Require all denied\n"); }
@file_put_contents($dir . '/' . date('Y-m') . '.log', str_replace("\n", ' | ', $text) . "\n", FILE_APPEND | LOCK_EX);

// Успех только если заявка реально ушла на почту или в Telegram; журнал — лишь резервная копия.
if (!$sent) http_response_code(502);
echo json_encode(['ok' => $sent]);
