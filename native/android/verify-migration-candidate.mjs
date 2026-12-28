import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';

const PKG = 'mx.ligajuventino.app';
export function fingerprint(value) {
  if (typeof value !== 'string' || !/^(?:[a-fA-F0-9]{64}|(?:[a-fA-F0-9]{2}:){31}[a-fA-F0-9]{2})$/.test(value))
    throw Error('Huella SHA-256 inválida.');
  return value.replaceAll(':','').toLowerCase();
}
export function metadata(badging, certificate) {
  const matches = [...badging.matchAll(/^package: name='([^']+)' versionCode='([0-9]+)'/gm)];
  const signers = new Set([...certificate.matchAll(/^(?:Signer #\d+|V\d+(?:\.\d+)? Signer(?: #\d+)?:?) certificate SHA-256 digest: ([a-fA-F0-9:]+)[\t ]*\r?$/gm)].map(match=>fingerprint(match[1])));
  if (matches.length !== 1 || signers.size !== 1)
    throw Error('APK sin paquete o con firma ambigua.');
  const version = Number(matches[0][2]);
  if (!Number.isSafeInteger(version) || version < 1 || version > 2147483647)
    throw Error('versionCode inválido.');
  return {packageName:matches[0][1], version, cert:[...signers][0]};
}
export function verifyMigration(oldApk, newApk, expected) {
  const pin = fingerprint(expected);
  if (oldApk.packageName !== PKG || newApk.packageName !== PKG)
    throw Error('Identificador de aplicación inesperado.');
  if (!Number.isSafeInteger(oldApk.version) || !Number.isSafeInteger(newApk.version) ||
      oldApk.version < 1 || newApk.version > 2147483647 || newApk.version <= oldApk.version)
    throw Error('La versión candidata debe superar a la publicada.');
  if (fingerprint(newApk.cert) !== pin)
    throw Error('La firma candidata no coincide con la huella autorizada.');
  if (fingerprint(oldApk.cert) === pin)
    throw Error('La firma no cambió: utilizar el flujo normal de actualización.');
  return {packageName:PKG,oldVersion:oldApk.version,newVersion:newApk.version,
    oldCert:fingerprint(oldApk.cert),newCert:pin,compatibleInPlace:false};
}
function inspect(apk, tools) {
  const opts={encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:8*1024*1024};
  return metadata(execFileSync(join(tools,'aapt'),['dump','badging',apk],opts),
    execFileSync(join(tools,'apksigner'),['verify','--print-certs',apk],opts));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [oldApk,newApk,expected]=process.argv.slice(2);
    if (!oldApk || !newApk || !expected || !process.env.ANDROID_BUILD_TOOLS)
      throw Error('Argumentos de verificación incompletos.');
    const info=verifyMigration(inspect(oldApk,process.env.ANDROID_BUILD_TOOLS),
      inspect(newApk,process.env.ANDROID_BUILD_TOOLS),expected);
    console.log(JSON.stringify(info,null,2));
  } catch(error) {
    // No reproducir stdout/stderr de herramientas externas ni otros datos del entorno.
    console.error(error.code ? 'No se pudo verificar la APK con Android Build Tools.' : error.message);
    process.exitCode=1;
  }
}
