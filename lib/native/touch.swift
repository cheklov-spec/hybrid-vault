import Foundation
import CryptoKit
import LocalAuthentication
import Security
import Darwin

private typealias HardwareKey = SecureEnclave.P256.KeyAgreement.PrivateKey
private typealias Peer = P256.KeyAgreement
private enum Failure: Error { case invalid, unavailable, unprotected, mismatch }
private let maxBlob = 4096
private let publicSize = 65 // Uncompressed X9.63 P-256 point, at the end of the blob.

private func context(interactive: Bool = false) -> LAContext {
    let ctx = LAContext()
    ctx.interactionNotAllowed = !interactive
    ctx.localizedFallbackTitle = ""
    ctx.touchIDAuthenticationAllowableReuseDuration = 0
    return ctx
}

private func available() -> Bool {
    let ctx = context()
    defer { ctx.invalidate() }
    return SecureEnclave.isAvailable &&
        ctx.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: nil) &&
        ctx.biometryType == .touchID
}

private func derive(_ secret: SharedSecret, id: Data) -> SymmetricKey {
    secret.hkdfDerivedSymmetricKey(using: SHA256.self, salt: id,
        sharedInfo: Data("ai.hplatform.hybrid-vault.touch/v1".utf8), outputByteCount: 32)
}

// Only the hardware key representation and the ephemeral peer's public point persist.
private func enroll(id: Data) throws -> (Data, SymmetricKey) {
    let ctx = context()
    defer { ctx.invalidate() }
    guard let acl = SecAccessControlCreateWithFlags(nil, kSecAttrAccessibleWhenUnlockedThisDeviceOnly,
        [.privateKeyUsage, .biometryCurrentSet], nil) else { throw Failure.unavailable }
    let hardware = try HardwareKey(accessControl: acl, authenticationContext: ctx)
    let peer = Peer.PrivateKey()
    let expected = derive(try peer.sharedSecretFromKeyAgreement(with: hardware.publicKey), id: id)
    let blob = hardware.dataRepresentation + peer.publicKey.x963Representation
    return (blob, expected)
}

private func requireInteraction(_ representation: Data, peer: Peer.PublicKey) throws {
    let ctx = context()
    defer { ctx.invalidate() }
    let key = try HardwareKey(dataRepresentation: representation, authenticationContext: ctx)
    do {
        _ = try key.sharedSecretFromKeyAgreement(with: peer)
    } catch let error as NSError where error.domain == LAError.errorDomain &&
        error.code == LAError.Code.notInteractive.rawValue {
        return // Only LAError.notInteractive (-1004) is the expected negative proof.
    }
    throw Failure.unprotected
}

private func unlock(blob: Data, id: Data, enrolling: Bool) throws -> SymmetricKey {
    guard blob.count > publicSize, blob.count <= maxBlob else { throw Failure.invalid }
    let representation = Data(blob.dropLast(publicSize))
    let peer = try Peer.PublicKey(x963Representation: Data(blob.suffix(publicSize)))
    try requireInteraction(representation, peer: peer)
    let ctx = context(interactive: true)
    defer { ctx.invalidate() }
    ctx.localizedReason = enrolling ? "Enable Touch ID for Hybrid Vault" : "Unlock Hybrid Vault"
    let key = try HardwareKey(dataRepresentation: representation, authenticationContext: ctx)
    return derive(try key.sharedSecretFromKeyAgreement(with: peer), id: id)
}

private func run() throws {
    for fd in [STDIN_FILENO, STDOUT_FILENO] {
        var info = stat()
        guard fstat(fd, &info) == 0, [S_IFIFO, S_IFSOCK].contains(info.st_mode & S_IFMT)
            else { throw Failure.invalid }
    }
    let limit = 65 + maxBlob
    var frame = Data()
    while let chunk = try FileHandle.standardInput.read(upToCount: limit + 1 - frame.count), !chunk.isEmpty {
        frame.append(chunk)
        guard frame.count <= limit else { throw Failure.invalid }
    }
    guard let op = frame.first else { throw Failure.invalid }
    if op == 0 {
        guard frame.count == 1, available() else { throw Failure.unavailable }
        return
    }
    guard (op == 1 && frame.count == 65) || (op == 2 && frame.count > 65 + publicSize)
        else { throw Failure.invalid }
    let id = frame.subdata(in: 1..<65)
    guard id.allSatisfy({ (48...57).contains($0) || (97...102).contains($0) }), available()
        else { throw Failure.invalid }
    let key: SymmetricKey
    let blob: Data
    if op == 1 {
        let (created, expected) = try enroll(id: id)
        blob = created
        key = try unlock(blob: blob, id: id, enrolling: true)
        guard key == expected else { throw Failure.mismatch }
    } else {
        blob = Data(frame.dropFirst(65))
        key = try unlock(blob: blob, id: id, enrolling: false)
    }
    var output = key.withUnsafeBytes { Data($0) }
    defer { output.resetBytes(in: 0..<output.count) }
    try FileHandle.standardOutput.write(contentsOf: output)
    if op == 1 { try FileHandle.standardOutput.write(contentsOf: blob) }
}

do { try run() } catch { exit(1) }
