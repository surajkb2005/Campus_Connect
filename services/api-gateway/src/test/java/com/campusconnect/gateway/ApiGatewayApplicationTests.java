package com.campusconnect.gateway;

import static org.junit.jupiter.api.Assertions.assertTrue;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cloud.gateway.route.RouteLocator;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class ApiGatewayApplicationTests {

	@Autowired
	private RouteLocator routeLocator;

	@Test
	void contextLoads() {
	}

	@Test
	void positionApplicationsRouteToClubService() {
		var routes = routeLocator.getRoutes().collectList().block();

		assertTrue(routes != null && routes.stream()
				.anyMatch(route -> route.getId().equals("club-position-applications")));
	}

}
