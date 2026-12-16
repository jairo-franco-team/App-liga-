import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, copyFileSync, constants, rmSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
const PACKAGE = 'mx.ligajuventino.app';
export function fingerprint(value) {
  const out = String(value ?? '').trim().replaceAll(':','').toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(out)) throw Error('Se necesita una huella SHA-256 válida de la firma de publicación.');
  return out;
}
export function checkSigner(output) {
  const matches = [...output.matchAll(/^Signer #\d+ certificate SHA-256 digest:\s*([0-9a-f:]+)\s*$/gmi)];
  if (matches.length !== 1) throw Error('La APK debe tener exactamente un firmante verificable.');
  return fingerprint(matches[0][1]);
}
export function packageInfo(output) {
  const m = output.match(/^package:\s+name='([^']+)'\s+versionCode='(\d+)'/m);
  if (!m || m[1] !== PACKAGE) throw Error('La APK no corresponde al identificador de Liga Juventino.');
  return { packageId: m[1], version: BigInt(m[2]) };
}
export function verifyUpgrade(baseline, candidate, pinned) {
  if (baseline.cert !== pinned || candidate.cert !== pinned)
    throw Error('No se reemplazó la APK publicada: las firmas no coinciden. Hay que confirmar una migración por separado.');
  if (baseline.packageId !== candidate.packageId || candidate.packageId !== PACKAGE)
    throw Error('No se reemplazó la APK publicada: cambió el identificador de aplicación.');
  if (candidate.version < baseline.version)
    throw Error('No se reemplazó la APK publicada: el número de versión retrocedió.');
}
function tool(cmd, args, label, env = process.env) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', env, timeout: 90000, maxBuffer: 4*1024*1024 });
  if (r.error || r.status !== 0) throw Error(label);
  return r.stdout;
}
export function main(argv = process.argv.slice(2), env = process.env) {
  const [input, output, previous, extra] = argv;
  if (extra || !input || !output || !previous || [input, previous].some(p=>p!=='--preview'&&resolve(p)===resolve(output)) || existsSync(output))
    throw Error('Uso: release-signing.mjs ENTRADA SALIDA REFERENCIA|--preview; SALIDA no debe existir.');
  const preview = previous === '--preview';
  const pinned = fingerprint(env.LJR_ANDROID_SIGNING_SHA256);
  const names = ['LJR_ANDROID_KEYSTORE_B64','LJR_ANDROID_STORE_PASSWORD','LJR_ANDROID_KEY_ALIAS','LJR_ANDROID_KEY_PASSWORD'];
  if (names.some(name=>!env[name])) throw Error('No hay una clave de publicación configurada. La descarga anterior no se modificó.');
  const {LJR_ANDROID_KEYSTORE_B64: encoded,LJR_ANDROID_KEY_ALIAS: alias,LJR_ANDROID_STORE_PASSWORD,LJR_ANDROID_KEY_PASSWORD} = env;
  const compact = encoded.replace(/\s/g,'');
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(compact) || !compact)
    throw Error('El archivo de firma no está en Base64 válido.');
  // Leave the encoded private key and the two passwords out of inspection subprocesses.
  const clean = {...env};
  for (const name of [...names, 'GH_TOKEN', 'GITHUB_TOKEN']) delete clean[name];
  const signer = env.APKSIGNER || 'apksigner', aapt = env.AAPT2 || 'aapt2';
  const inspect = p=>({
    cert:checkSigner(tool(signer, ['verify','--print-certs',p], 'No se pudo verificar la firma de una APK.', clean)),
    ...packageInfo(tool(aapt, ['dump','badging',p], 'No se pudo leer el paquete de Android.', clean))
  });
  const baseline = preview ? null : inspect(previous);
  if (baseline && baseline.cert !== pinned)
    throw Error('La clave configurada no coincide con la APK publicada. Usa la vista previa para probar una firma nueva sin reemplazarla.');
  const privateDir = mkdtempSync(join(tmpdir(), 'liga-sign-'));
  try {
    const key = join(privateDir, 'release.keystore'), candidate = join(privateDir, 'candidate.apk');
    writeFileSync(key, Buffer.from(compact,'base64'), { mode:0o600, flag:'wx' });
    tool(signer, ['sign','--ks',key,'--ks-key-alias',alias,'--ks-pass','env:LJR_ANDROID_STORE_PASSWORD',
      '--key-pass','env:LJR_ANDROID_KEY_PASSWORD','--out',candidate,resolve(input)],
      'No se pudo firmar la APK. Comprueba el archivo de firma, el alias y las contraseñas en GitHub.',
      {...clean,LJR_ANDROID_STORE_PASSWORD,LJR_ANDROID_KEY_PASSWORD});
    const info = inspect(candidate);
    if (info.cert !== pinned) throw Error('La firma de la APK candidata no coincide con la huella configurada.');
    if (baseline) verifyUpgrade(baseline,info,pinned);
    copyFileSync(candidate,output,constants.COPYFILE_EXCL); // Never overwrite if output was created meanwhile.
    console.log(preview?'APK candidata verificada. No publicar automáticamente.':'Firma y compatibilidad de actualización verificadas.');
  } finally {
    rmSync(privateDir,{recursive:true,force:true});
  }
}
if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  try {main();} catch (e) {console.error(e.message);process.exitCode=1;}
}
