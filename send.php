<?php
declare(strict_types=1);

// Разрешаем только POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit('Method Not Allowed');
}

// Куда отправлять
$to = 'info@megaorion.ru';
$subject = 'Новая заявка с сайта Megaorion';

// Проверка обязательных полей
$name    = trim($_POST['name'] ?? '');
$phone   = trim($_POST['phone'] ?? '');
$email   = trim($_POST['email'] ?? '');
$message = trim($_POST['message'] ?? '');

if ($name === '' || $phone === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(422);
    exit('Заполните обязательные поля корректно.');
}

// Защита от заголовочной инъекции
$name  = str_replace(["\r", "\n"], ' ', $name);
$email = str_replace(["\r", "\n"], ' ', $email);

// Тело письма
$body = "Новая заявка с сайта\n\n"
      . "Имя и должность: {$name}\n"
      . "Телефон: {$phone}\n"
      . "Email: {$email}\n"
      . "Сообщение:\n{$message}\n\n"
      . "IP: " . ($_SERVER['REMOTE_ADDR'] ?? 'unknown') . "\n"
      . "Дата: " . date('Y-m-d H:i:s') . "\n";

// Заголовки
$headers = [
    'From: Megaorion <no-reply@megaorion.ru>',
    "Reply-To: {$email}",
    'Content-Type: text/plain; charset=UTF-8',
    'MIME-Version: 1.0',
];

// Вложение
$attachmentPath = null;
$attachmentName = null;

if (!empty($_FILES['file']['tmp_name']) && is_uploaded_file($_FILES['file']['tmp_name'])) {
    $maxSize = 10 * 1024 * 1024; // 10 МБ
    $allowed = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];

    if ($_FILES['file']['size'] > $maxSize) {
        http_response_code(413);
        exit('Файл слишком большой (максимум 10 МБ).');
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($_FILES['file']['tmp_name']);

    if (!in_array($mime, $allowed, true)) {
        http_response_code(415);
        exit('Недопустимый тип файла. Разрешены PDF, DOC, DOCX.');
    }

    $attachmentPath = $_FILES['file']['tmp_name'];
    $attachmentName = basename($_FILES['file']['name']);
}

// Отправка
if ($attachmentPath) {
    $boundary = '----=_Boundary_' . md5((string) microtime(true));

    $headers = [
        'From: Megaorion <no-reply@megaorion.ru>',
        "Reply-To: {$email}",
        'MIME-Version: 1.0',
        "Content-Type: multipart/mixed; boundary=\"{$boundary}\"",
    ];

    $body = "--{$boundary}\r\n"
          . "Content-Type: text/plain; charset=UTF-8\r\n"
          . "Content-Transfer-Encoding: 8bit\r\n\r\n"
          . $body . "\r\n"
          . "--{$boundary}\r\n"
          . "Content-Type: {$mime}; name=\"{$attachmentName}\"\r\n"
          . "Content-Disposition: attachment; filename=\"{$attachmentName}\"\r\n"
          . "Content-Transfer-Encoding: base64\r\n\r\n"
          . chunk_split(base64_encode(file_get_contents($attachmentPath))) . "\r\n"
          . "--{$boundary}--";
}

$sent = mail($to, $subject, $body, implode("\r\n", $headers));

if (!$sent) {
    http_response_code(500);
    exit('Не удалось отправить письмо.');
}

http_response_code(200);
echo 'OK';