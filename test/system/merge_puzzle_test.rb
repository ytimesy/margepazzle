require "application_system_test_case"

class MergePuzzleTest < ApplicationSystemTestCase
  test "player can start a new run" do
    visit root_path

    assert_text "Merge Puzzle"
    click_on "Start Game"

    assert_selector ".merge-puzzle__score-card", text: "SCORE"
    assert_selector ".merge-puzzle__cell", count: 16
    assert_button "Restart"
  end
end
