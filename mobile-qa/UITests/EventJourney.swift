import XCTest

final class EventJourney: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "online.lansa.mobile")
    func visible(_ name: String, timeout: TimeInterval = 30) -> XCUIElement {
        let candidates = app.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] %@ OR identifier ==[c] %@", name, name))
        let target = candidates.firstMatch
        let found = target.waitForExistence(timeout: timeout)
        if !found { print("SCREEN TREE " + app.debugDescription); saveScreen("Missing " + name) }
        XCTAssertTrue(found, "Missing " + name)
        return target
    }
    func tap(_ name: String) {
        let target = visible(name)
        for _ in 0..<4 where !target.isHittable { app.swipeUp() }
        target.tap()
    }
    func saveScreen(_ name: String) {
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }
    func testSignInAppearance() throws {
        continueAfterFailure = false
        app.launch()
        tap("Log in")
        _ = visible("Welcome Back", timeout: 35)
        saveScreen("Sign in as delivered")
    }
    func testLoginScreenAndSessionStorage() throws {
        continueAfterFailure = false
        app.launch()
        tap("Log in")
        _ = visible("Welcome Back", timeout: 35)
        saveScreen("Sign in")
        _ = visible("QA session ready", timeout: 18)
    }
    func testGuestRegistersAndOpensPass() throws {
        continueAfterFailure = false
        app.launch()
        tap("Skip intro")
        tap("Try the event demo")
        _ = visible("Reserve your place")
        saveScreen("Invitation")
        let individual = app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH[c] %@", "Individual")).firstMatch
        let exists = individual.waitForExistence(timeout: 15)
        if !exists { print("SCREEN TREE " + app.debugDescription) }
        XCTAssertTrue(exists)
        for _ in 0..<3 where !individual.isHittable { app.swipeUp() }
        individual.tap()
        tap("Get my pass")
        _ = visible("You're on the list")
        tap("View my admission pass")
        _ = visible("DEMO15JANUOC")
        saveScreen("Admission pass")
    }
}
