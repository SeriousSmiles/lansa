import XCTest

final class EventJourney: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "online.lansa.mobile")
    func visible(_ name: String, timeout: TimeInterval = 30) -> XCUIElement {
        let candidates = app.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] %@ OR identifier ==[c] %@", name, name))
        let target = candidates.firstMatch
        XCTAssertTrue(target.waitForExistence(timeout: timeout), "Missing " + name)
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
    func testGuestRegistersAndOpensPass() throws {
        continueAfterFailure = false
        app.launch()
        tap("Log in")
        XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 35))
        _ = visible("Welcome Back")
        saveScreen("Sign in")
        tap("‹ Introduction")
        tap("Skip intro")
        tap("Try the event demo")
        _ = visible("Reserve your place")
        saveScreen("Invitation")
        let individual = app.webViews.firstMatch.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH[c] %@", "Individual")).firstMatch
        XCTAssertTrue(individual.waitForExistence(timeout: 15))
        for _ in 0..<3 where !individual.isHittable { app.swipeUp() }
        individual.tap()
        tap("Get my pass")
        _ = visible("You're on the list")
        tap("View my admission pass")
        _ = visible("DEMO15JANUOC")
        saveScreen("Admission pass")
    }
}
