import { Kind, parse, type OperationDefinitionNode } from "graphql";
import { describe, expect, it } from "vitest";

import { PULL_REQUESTS_QUERY } from "./pull-requests-query";

describe("PULL_REQUESTS_QUERY", () => {
  it("parses and asks for viewer, repository and rateLimit at the top level", () => {
    // parse() throws on a syntax error, such as a missing brace.
    const document = parse(PULL_REQUESTS_QUERY);
    const operation = document.definitions[0] as OperationDefinitionNode;

    const topLevelFields = operation.selectionSet.selections.map((selection) =>
      selection.kind === Kind.FIELD ? selection.name.value : selection.kind,
    );

    expect(topLevelFields).toEqual(["viewer", "repository", "rateLimit"]);
  });
});
