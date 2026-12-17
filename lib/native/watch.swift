import AppKit
import Darwin

// One-way notifications only. No configuration, vault data or commands cross
// these pipes. A closed parent pipe (or any unexpected input) ends the helper.
for fd in [STDIN_FILENO, STDOUT_FILENO] {
    var info = stat()
    guard fstat(fd, &info) == 0, [S_IFIFO, S_IFSOCK].contains(info.st_mode & S_IFMT)
        else { exit(1) }
}
let parent = DispatchSource.makeReadSource(fileDescriptor: STDIN_FILENO, queue: .global())
parent.setEventHandler {
    var byte: UInt8 = 0
    if read(STDIN_FILENO, &byte, 1) >= 0 || errno != EINTR { exit(0) }
}
parent.resume()

func emit(_ byte: UInt8) {
    var value = byte
    guard write(STDOUT_FILENO, &value, 1) == 1 else { exit(1) }
}

final class Monitor: NSObject {
    @objc func lock(_ notification: Notification) { emit(0x4c) } // L
}
let monitor = Monitor()
let workspace = NSWorkspace.shared.notificationCenter
for name in [NSWorkspace.willSleepNotification, NSWorkspace.didWakeNotification,
             NSWorkspace.screensDidSleepNotification, NSWorkspace.sessionDidResignActiveNotification] {
    workspace.addObserver(monitor, selector: #selector(Monitor.lock(_:)), name: name, object: nil)
}
// DistributedNotificationCenter is public; this particular notification name
// isn't a stable OS contract. A notification can only *lock*, never unlock.
DistributedNotificationCenter.default().addObserver(monitor, selector: #selector(Monitor.lock(_:)),
    name: Notification.Name("com.apple.screenIsLocked"), object: nil, suspensionBehavior: .deliverImmediately)
emit(0x52) // R: all observers registered
withExtendedLifetime((parent, monitor)) { RunLoop.main.run() }
