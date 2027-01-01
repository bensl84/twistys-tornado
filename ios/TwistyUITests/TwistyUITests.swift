import XCTest

final class TwistyUITests: XCTestCase {
    // Private simulator harness only. Use the actual menus, clock, and touch controls.
    @MainActor
    func testMedia() {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launch()
        let blue = app.buttons["Start with a blue tornado"]
        XCTAssertTrue(blue.waitForExistence(timeout: 35))
        let short = app.switches.matching(NSPredicate(format: "label BEGINSWITH[c] %@", "Short")).firstMatch
        XCTAssertTrue(short.waitForExistence(timeout: 10))
        short.tap()
        var origin = ProcessInfo.processInfo.systemUptime
        func elapsed() -> Double { ProcessInfo.processInfo.systemUptime - origin }
        func waitUntil(_ seconds: Double) {
            let remaining = seconds - elapsed()
            if remaining > 0 { Thread.sleep(forTimeInterval: remaining) }
        }
        func grab(_ prefix: String) {
            let label = String(format: "%@-%06d", prefix, Int(1000 * elapsed()))
            screenshot(label, app)
        }
        func point(_ x: CGFloat, _ y: CGFloat) -> XCUICoordinate {
            app.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y))
        }
        func sweep(_ x: CGFloat, _ y: CGFloat, _ hold: Double = 0.45) {
            point(0.5,0.63).press(forDuration: 0.08, thenDragTo: point(x,y), withVelocity: .fast, thenHoldForDuration: hold)
        }
        origin = ProcessInfo.processInfo.systemUptime
        blue.tap()
        let pause = app.buttons["Pause game"]
        XCTAssertTrue(pause.waitForExistence(timeout: 15))
        let route: [(CGFloat,CGFloat)] = [(0.72,0.27),(0.89,0.52),(0.74,0.80),(0.23,0.78),(0.12,0.43),(0.34,0.24)]
        var n = 0
        while elapsed() < 43.5 {
            let dest = route[n % route.count]
            sweep(dest.0, dest.1, 0.65)
            n += 1
            if n == 1 || n % 3 == 0 || elapsed() > 34 { grab("Town") }
        }
        waitUntil(46)
        grab("Town")
        waitUntil(50.8)
        grab("Solar")
        n = 0
        while elapsed() < 79.2 {
            let dest = route[n % route.count]
            sweep(dest.0, dest.1, 0.35)
            n += 1
            grab("Solar")
            if elapsed() > 68 { waitUntil(elapsed() + 0.18); grab("Solar") }
        }
        endActiveRun(app)
        let rush = app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH[c] %@", "Destruction Rush")).firstMatch
        XCTAssertTrue(rush.waitForExistence(timeout: 10))
        rush.tap()
        origin = ProcessInfo.processInfo.systemUptime
        blue.tap()
        XCTAssertTrue(pause.waitForExistence(timeout: 15))
        n = 0
        while elapsed() < 37 {
            let dest = route[(n+1) % route.count]
            sweep(dest.0, dest.1)
            n += 1
            grab("Rush")
        }
        endActiveRun(app)
    }

    @MainActor
    func testRushAndSkins() {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launch()
        let skins = app.descendants(matching: .any)
            .matching(NSPredicate(format: "label BEGINSWITH[c] %@", "Tornado skins")).firstMatch
        XCTAssertTrue(skins.waitForExistence(timeout: 35))
        skins.tap()
        let done = app.buttons["Done"]
        XCTAssertTrue(done.waitForExistence(timeout: 8))
        screenshot("Tornado skins", app)
        done.tap()
        let rush = app.descendants(matching: .any)
            .matching(NSPredicate(format: "label BEGINSWITH[c] %@", "Destruction Rush")).firstMatch
        XCTAssertTrue(rush.waitForExistence(timeout: 8))
        rush.tap()
        app.buttons["Start with a blue tornado"].tap()
        XCTAssertTrue(app.buttons["Pause game"].waitForExistence(timeout: 15))
        let center = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.55))
        center.press(forDuration: 0.15, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.70, dy: 0.5)))
        screenshot("Destruction Rush", app)
        Thread.sleep(forTimeInterval: 59)
        let retry = app.buttons["Try again"]
        XCTAssertTrue(retry.waitForExistence(timeout: 35))
        screenshot("Rush results", app)
        retry.tap()
        XCTAssertTrue(app.buttons["Pause game"].waitForExistence(timeout: 15))
        endActiveRun(app)
    }

    @MainActor
    func testCollectionBookAndWorldChoice() {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launch()
        // WebKit can expose a button with aria-haspopup="dialog" as an Other element.
        let book = app.descendants(matching: .any)
            .matching(NSPredicate(format: "label CONTAINS[c] %@", "Worlds & collection book")).firstMatch
        XCTAssertTrue(book.waitForExistence(timeout: 35), app.debugDescription)
        book.tap()
        let choose = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Choose ")).firstMatch
        XCTAssertTrue(choose.waitForExistence(timeout: 8), app.debugDescription)
        XCTAssertTrue(choose.isHittable)
        screenshot("Collection book", app)
        choose.tap()
        let blue = app.buttons["Start with a blue tornado"]
        XCTAssertTrue(blue.waitForExistence(timeout: 8))
        blue.tap()
        XCTAssertTrue(app.buttons["Pause game"].waitForExistence(timeout: 15))
        endActiveRun(app)
    }

    @MainActor
    func testGameMenusAndSavedSettings() {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launch()

        let blue = app.buttons["Start with a blue tornado"]
        XCTAssertTrue(blue.waitForExistence(timeout: 35))
        XCTAssertTrue(blue.isHittable)
        screenshot("Home", app)

        app.buttons["Privacy"].tap()
        XCTAssertTrue(app.alerts["Privacy"].waitForExistence(timeout: 5))
        app.alerts.buttons["Done"].tap()

        let short = app.switches
            .matching(NSPredicate(format: "label BEGINSWITH[c] %@", "Short")).firstMatch
        XCTAssertTrue(short.waitForExistence(timeout: 8), app.debugDescription)
        XCTAssertTrue(short.isHittable, app.debugDescription)
        short.tap()
        let mute = app.switches["Turn sound off"]
        let unmute = app.switches["Turn sound on"]
        if mute.exists {
            mute.tap()
        }
        XCTAssertTrue(unmute.waitForExistence(timeout: 5), app.debugDescription)

        blue.tap()
        let pause = app.buttons["Pause game"]
        XCTAssertTrue(pause.waitForExistence(timeout: 15))
        let center = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.6))
        let destination = app.coordinate(withNormalizedOffset: CGVector(dx: 0.68, dy: 0.52))
        center.press(forDuration: 0.08, thenDragTo: destination)
        screenshot("Town", app)

        pause.tap()
        let pauseMenu = app.alerts["Game paused"]
        XCTAssertTrue(pauseMenu.waitForExistence(timeout: 5))
        pauseMenu.buttons["Resume"].tap()
        XCTAssertTrue(pause.isHittable)

        pause.tap()
        XCTAssertTrue(pauseMenu.waitForExistence(timeout: 5))
        pauseMenu.buttons["End this run"].tap()
        XCTAssertTrue(blue.waitForExistence(timeout: 15))
        XCTAssertFalse(pause.exists)
        XCTAssertTrue(unmute.waitForExistence(timeout: 5), app.debugDescription)

        app.terminate()
        app.launch()
        XCTAssertTrue(blue.waitForExistence(timeout: 35))
        XCTAssertTrue(unmute.waitForExistence(timeout: 5), app.debugDescription)
        // Check the retained choice before time starts. A slow simulator may
        // take more than five seconds to return the first gameplay snapshot.
        XCTAssertTrue(app.staticTexts["Up to 3 min for the full run"].waitForExistence(timeout: 8))
        blue.tap()
        XCTAssertTrue(pause.waitForExistence(timeout: 15))
        // WebKit may split the clock into adjacent label and value nodes.
        // Match their row so the elapsed time cannot stand in for the countdown.
        let clock = app.staticTexts.matching(NSPredicate(
            format: "label BEGINSWITH %@", "Level time left"
        )).firstMatch
        XCTAssertTrue(clock.waitForExistence(timeout: 8), app.debugDescription)
        let seconds = "0:([0-3][0-9]|4[0-5])"
        if clock.label == "Level time left" {
            let anchor = clock.frame
            let values = app.staticTexts.matching(NSPredicate(format: "label MATCHES %@", seconds))
            XCTAssertTrue(values.allElementsBoundByIndex.contains {
                let frame = $0.frame
                return abs(frame.midY - anchor.midY) < 5 && abs(frame.minX - anchor.maxX) < 12
            }, app.debugDescription)
        } else {
            XCTAssertNotNil(clock.label.range(of: "^Level time left " + seconds, options: .regularExpression))
        }
        endActiveRun(app)
    }

    // Leave WebKit idle so the next launch never has to terminate a live WebGL run.
    @MainActor
    private func endActiveRun(_ app: XCUIApplication) {
        app.buttons["Pause game"].tap()
        let menu = app.alerts["Game paused"]
        XCTAssertTrue(menu.waitForExistence(timeout: 10))
        menu.buttons["End this run"].tap()
        XCTAssertTrue(app.buttons["Start with a blue tornado"].waitForExistence(timeout: 25))
    }

    @MainActor
    func testReturnsToStartFromCompletedShortRun() {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launch()

        let blue = app.buttons["Start with a blue tornado"]
        XCTAssertTrue(blue.waitForExistence(timeout: 35))
        let short = app.switches
            .matching(NSPredicate(format: "label BEGINSWITH[c] %@", "Short")).firstMatch
        XCTAssertTrue(short.waitForExistence(timeout: 8))
        short.tap()
        blue.tap()

        let backToStart = app.buttons["Back to start"]
        // Avoid hundreds of accessibility snapshots during the unattended run.
        // The results stay open until tapped. Keep the same 240-second budget.
        Thread.sleep(forTimeInterval: 165)
        XCTAssertTrue(backToStart.waitForExistence(timeout: 75))
        XCTAssertTrue(backToStart.isHittable)
        screenshot("Completed Short Run", app)
        backToStart.tap()

        XCTAssertTrue(blue.waitForExistence(timeout: 25))
        XCTAssertFalse(app.buttons["Pause game"].exists)
        XCTAssertTrue(app.staticTexts["Up to 3 min for the full run"].exists)
    }

    @MainActor
    private func screenshot(_ name: String, _ app: XCUIApplication) {
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }
}
