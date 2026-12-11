# Generate a verifier for the optional loopback administrator API.
$password = Read-Host 'New local admin password (16 to 200 characters)' -AsSecureString
if ($password.Length -lt 16 -or $password.Length -gt 200) {
  throw 'Use a password between 16 and 200 characters.'
}
$salt = New-Object byte[] 16
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
try { $rng.GetBytes($salt) } finally { $rng.Dispose() }

$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
try {
  $plaintext = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
  $kdf = [Security.Cryptography.Rfc2898DeriveBytes]::new($plaintext, $salt, 600000, [Security.Cryptography.HashAlgorithmName]::SHA256)
  try { $digest = $kdf.GetBytes(32) } finally { $kdf.Dispose() }
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
  $plaintext = $null
  $password.Dispose()
}

$saltHex = [BitConverter]::ToString($salt).Replace('-', '').ToLowerInvariant()
$hashHex = [BitConverter]::ToString($digest).Replace('-', '').ToLowerInvariant()
"${saltHex}:$hashHex"
