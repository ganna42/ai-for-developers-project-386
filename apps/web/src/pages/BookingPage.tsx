import { Anchor, Container, Stack, Text, Title } from '@mantine/core';
import { Link } from 'react-router';

export function BookingPage() {
  return (
    <Container size="sm" py="xl">
      <Stack gap="md">
        <Title order={1}>Запись на звонок</Title>
        <Text c="dimmed">Скоро здесь можно будет выбрать время.</Text>
        <Anchor component={Link} to="/" w="fit-content">
          На главную
        </Anchor>
      </Stack>
    </Container>
  );
}
