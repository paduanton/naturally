<?php
declare(strict_types=1);

// Test-only front controller mounted outside /app in a disposable CLI container.
// Follow the candidate's Integration/SocialiteProviderTest: only Guzzle is simulated.
use App\Modules\Identity\Application\OAuthProvider;
use App\Modules\Identity\Infrastructure\SocialiteOAuthProvider;
use App\Shared\Infrastructure\RuntimeConfiguration;
use GuzzleHttp\Client;
use GuzzleHttp\Handler\MockHandler;
use GuzzleHttp\HandlerStack;
use GuzzleHttp\Psr7\Response;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;

if (PHP_SAPI !== 'cli-server' || ($_SERVER['HTTP_HOST'] ?? '') !== 'localhost:4200'
    || getenv('NATURALLY_CONFIG_PATH') !== '/app/settings/local.json') {
    http_response_code(403);
    exit;
}

require '/app/vendor/autoload.php';
$app = require '/app/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
$local = $app->make(RuntimeConfiguration::class);
if ($local->environment !== 'local' || $local->url !== 'http://localhost:4200'
    || $local->database['host'] !== 'db' || $local->redis['host'] !== 'redis'
    || $local->mail['host'] !== 'mailpit') {
    http_response_code(403);
    exit;
}

// Only used to instantiate Socialite. No real OAuth credentials or application keys.
$dir = '/tmp/synthetic-socialite';
if (!is_dir($dir)) {
    mkdir($dir, 0700);
    $config = json_decode(file_get_contents('/app/settings/testing.json'), true, flags: JSON_THROW_ON_ERROR);
    $config['url'] = 'https://localhost:4200';
    foreach (['google', 'facebook', 'x'] as $name) {
        $config['oauth'][$name] = ['client_id' => 'naturally-e2e-'.$name];
        file_put_contents("$dir/oauth_{$name}_client_secret", bin2hex(random_bytes(32)));
    }
    file_put_contents("$dir/app_key", 'base64:'.base64_encode(random_bytes(32)));
    file_put_contents("$dir/db_password", bin2hex(random_bytes(32)));
    file_put_contents("$dir/config.json", json_encode($config, JSON_THROW_ON_ERROR));
    file_put_contents("$dir/subject", bin2hex(random_bytes(16)));
}
$settings = RuntimeConfiguration::load("$dir/config.json", $dir);
$subject = file_get_contents("$dir/subject");
$claims = match (parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH)) {
    '/api/v1/auth/social/google/callback' => [
        'sub' => $subject, 'email' => "$subject@example.test", 'hd' => 'example.test', 'email_verified' => true,
    ],
    '/api/v1/auth/social/facebook/callback' => ['id' => $subject, 'email' => "$subject@example.test"],
    '/api/v1/auth/social/x/callback' => ['data' => ['id' => $subject]],
    default => [],
};
$json = static fn (array $values) => new Response(200, ['Content-Type' => 'application/json'], json_encode($values, JSON_THROW_ON_ERROR));
$transport = new MockHandler([
    $json(['access_token' => bin2hex(random_bytes(32)), 'token_type' => 'Bearer']),
    $json($claims),
]);
$app->instance(OAuthProvider::class, new SocialiteOAuthProvider(
    $settings, new Client(['handler' => HandlerStack::create($transport), 'allow_redirects' => false])
));
$app->handleRequest(Request::capture());
