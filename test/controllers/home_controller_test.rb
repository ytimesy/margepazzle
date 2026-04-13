require "test_helper"

class HomeControllerTest < ActionDispatch::IntegrationTest
  test "renders the merge puzzle landing page" do
    get root_url, headers: { "User-Agent" => modern_browser_user_agent }

    assert_response :success
    assert_select "h1", "Merge Puzzle"
    assert_select "[data-controller='merge-puzzle']", 1
    assert_select "button", text: "Start Game"
  end

  private

  def modern_browser_user_agent
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_4) AppleWebKit/537.36 "\
      "(KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36"
  end
end
