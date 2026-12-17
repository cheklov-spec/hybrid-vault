import Foundation
import Security
import LocalAuthentication
import Darwin

private func result(_ status: OSStatus) -> Int32 {
    switch status {
    case errSecSuccess: return 0
    case errSecItemNotFound: return 3
    case errSecDuplicateItem: return 4
    case errSecUserCanceled: return 5
    case errSecAuthFailed: return 6
    case errSecMissingEntitlement, errSecInteractionNotAllowed, errSecNotAvailable: return 7
    default: return 1
    }
}

private func main() -> Int32 {
    var file = stat()
    for fd in [STDIN_FILENO, STDOUT_FILENO] {
        guard fstat(fd, &file) == 0, [S_IFIFO, S_IFSOCK].contains(file.st_mode & S_IFMT) else { return 2 }
    }
    var frame = Data()
    defer { frame.resetBytes(in: 0..<frame.count) }
    do {
        while frame.count < 98, let chunk = try FileHandle.standardInput.read(upToCount: 98 - frame.count), !chunk.isEmpty {
            frame.append(chunk)
        }
    } catch { return 2 }
    guard let op = frame.first, (1...3).contains(op), frame.count == (op == 1 ? 97 : 65),
          let id = String(data: frame[1..<65], encoding: .ascii), id.allSatisfy({ $0.isHexDigit }) else { return 2 }
    let service = "ai.hplatform.hybrid-vault.keychain"
    guard let task = SecTaskCreateFromSelf(nil),
          let group = SecTaskCopyValueForEntitlement(task, "com.apple.application-identifier" as CFString, nil) as? String,
          group.hasSuffix("." + service) else { return 7 }
    var query: [CFString: Any] = [
        kSecClass: kSecClassGenericPassword,
        kSecUseDataProtectionKeychain: true,
        kSecAttrAccessGroup: group,
        kSecAttrSynchronizable: false,
        kSecAttrService: service,
        kSecAttrAccount: id.lowercased(),
    ]
    if op == 1 {
        guard let acl = SecAccessControlCreateWithFlags(nil, kSecAttrAccessibleWhenUnlockedThisDeviceOnly,
                                                       .userPresence, nil) else { return 7 }
        query[kSecAttrAccessControl] = acl
        query[kSecValueData] = frame.subdata(in: 65..<97)
        return result(SecItemAdd(query as CFDictionary, nil))
    }
    let context = LAContext()
    defer { context.invalidate() }
    context.localizedReason = op == 2 ? "Unlock Hybrid Vault" : "Remove the Hybrid Vault key from this Mac"
    query[kSecUseAuthenticationContext] = context
    query[kSecReturnData] = true
    query[kSecMatchLimit] = kSecMatchLimitOne
    // Deletion on its own does not reliably require user presence. Read the
    // protected item first and reuse this freshly authorized context only here.
    var value: CFTypeRef?
    let status = SecItemCopyMatching(query as CFDictionary, &value)
    if op == 3 && status == errSecItemNotFound { return 0 }
    guard status == errSecSuccess else { return result(status) }
    guard var key = value as? Data, key.count == 32 else { return 1 }
    value = nil
    defer { key.resetBytes(in: 0..<key.count) }
    if op == 3 {
        query.removeValue(forKey: kSecReturnData)
        query.removeValue(forKey: kSecMatchLimit)
        let deletion = SecItemDelete(query as CFDictionary)
        return deletion == errSecItemNotFound ? 0 : result(deletion)
    }
    do { try FileHandle.standardOutput.write(contentsOf: key) } catch { return 1 }
    return 0
}

exit(main())
