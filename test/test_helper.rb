ENV["RAILS_ENV"] ||= "test"
require_relative "../config/environment"
require "rails/test_help"

if Gem.loaded_specs["minitest"]&.version&.segments&.first.to_i >= 6
  module Rails
    module LineFiltering
      def run(*args, **kwargs, &block)
        super
      end

      def run_suite(reporter, options = {})
        options = options.merge(filter: Rails::TestUnit::Runner.compose_filter(self, options[:filter]))
        super
      end
    end
  end
end

module ActiveSupport
  class TestCase
    # Run tests in parallel with specified workers
    parallelize(workers: :number_of_processors)

    # Add more helper methods to be used by all tests here...
  end
end
