import "@typespec/http";

using TypeSpec.Http;

@service(#{ title: "Booking Service" })
namespace BookingService;

model HealthResponse {
  status: "ok";
}

@route("/health")
@get
op getHealth(): HealthResponse;
